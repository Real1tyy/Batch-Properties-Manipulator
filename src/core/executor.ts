import type { App, TFile } from "obsidian";
import {
  getUserFrontmatter,
  compareFrontmatter,
} from "@real1ty-obsidian-plugins";
import type { Frontmatter } from "@real1ty-obsidian-plugins";
import type { Operation, FileDiff, OperationScope } from "../types";
import { MacroCommand } from "./commands/command";
import { EditFrontmatterCommand } from "./commands/edit-frontmatter-command";
import { evaluateTransform } from "./transform-evaluator";

export interface ExecuteOptions {
  scope: OperationScope;
  scopePath: string;
  includeSubfolders: boolean;
  operations: Operation[];
}

export interface ExecuteResult {
  macroCommand: MacroCommand;
  diffs: FileDiff[];
  fileCount: number;
  errors: Array<{ filePath: string; error: string }>;
}

function collectFiles(app: App, options: ExecuteOptions): TFile[] {
  const allFiles = app.vault.getMarkdownFiles();

  if (options.scope === "vault") {
    return allFiles;
  }

  const folderPath = options.scopePath;

  return allFiles.filter((file) => {
    if (options.includeSubfolders) {
      return (
        file.path.startsWith(folderPath + "/") ||
        file.path.startsWith(folderPath + "\\")
      );
    }
    const dir = file.path.substring(0, file.path.lastIndexOf("/"));
    return dir === folderPath;
  });
}

function applyOperations(
  frontmatter: Frontmatter,
  operations: Operation[],
): { result: Frontmatter; error?: string } {
  let current: Frontmatter = structuredClone(frontmatter) as Frontmatter;

  for (const op of operations) {
    if (op.type === "delete") {
      const updated = { ...current };
      delete updated[op.key];
      current = updated;
    } else if (op.type === "set") {
      current = { ...current, [op.key]: op.value };
    } else if (op.type === "transform") {
      const transformResult = evaluateTransform(op.code, current);
      if (!transformResult.success) {
        return { result: current, error: transformResult.error };
      }
      current = transformResult.result!;
    }
  }

  return { result: current };
}

export async function executeOperations(
  app: App,
  options: ExecuteOptions,
): Promise<ExecuteResult> {
  const files = collectFiles(app, options);
  const macro = new MacroCommand();
  const diffs: FileDiff[] = [];
  const errors: Array<{ filePath: string; error: string }> = [];

  for (const file of files) {
    const before = getUserFrontmatter(app, file);
    const { result: after, error } = applyOperations(
      before,
      options.operations,
    );

    if (error) {
      errors.push({ filePath: file.path, error });
      continue;
    }

    const diff = compareFrontmatter(before, after);

    if (diff.hasChanges) {
      diffs.push({ filePath: file.path, diff });
      macro.addCommand(new EditFrontmatterCommand(app, file, before, after));
    }
  }

  return {
    macroCommand: macro,
    diffs,
    fileCount: files.length,
    errors,
  };
}
