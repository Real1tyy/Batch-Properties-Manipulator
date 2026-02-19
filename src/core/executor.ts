import type { App, TFile } from "obsidian";
import {
  getUserFrontmatter,
  compareFrontmatter,
  buildPropertyMapping,
  sanitizeExpression,
} from "@real1ty-obsidian-plugins";
import type { Frontmatter } from "@real1ty-obsidian-plugins";
import type { Operation, FileDiff, OperationScope, FileFilter } from "../types";
import { MacroCommand } from "./commands/command";
import { EditFrontmatterCommand } from "./commands/edit-frontmatter-command";
import { evaluateTransform } from "./transform-evaluator";

export interface CollectOptions {
  scope: OperationScope;
  scopePath: string;
  includeSubfolders: boolean;
  filter?: FileFilter;
}

export interface ExecuteOptions extends CollectOptions {
  operations: Operation[];
}

export interface ExecuteResult {
  macroCommand: MacroCommand;
  diffs: FileDiff[];
  fileCount: number;
  errors: Array<{ filePath: string; error: string }>;
}

function matchesScope(file: TFile, options: CollectOptions): boolean {
  if (options.scope === "vault") return true;

  const folderPath = options.scopePath;

  if (options.includeSubfolders) {
    return (
      file.path.startsWith(folderPath + "/") ||
      file.path.startsWith(folderPath + "\\")
    );
  }

  const dir = file.path.substring(0, file.path.lastIndexOf("/"));
  return dir === folderPath;
}

function matchesFilter(
  file: TFile,
  frontmatter: Frontmatter,
  filter: FileFilter,
): boolean {
  if (filter.pathRegex.trim()) {
    try {
      const regex = new RegExp(filter.pathRegex);
      if (!regex.test(file.path)) return false;
    } catch {
      return false;
    }
  }

  if (filter.filenameJs.trim()) {
    try {
      const name = file.basename;
      const fn = new Function(
        "includes",
        "startsWith",
        "endsWith",
        "matches",
        "fileName",
        "filePath",
        `"use strict"; return ${filter.filenameJs};`,
      );
      const result = fn(
        (s: string) => name.includes(s),
        (s: string) => name.startsWith(s),
        (s: string) => name.endsWith(s),
        (r: RegExp) => r.test(name),
        name,
        file.path,
      );
      if (!result) return false;
    } catch {
      return false;
    }
  }

  if (filter.frontmatterJs.trim()) {
    try {
      const keys = Object.keys(frontmatter);
      const mapping = buildPropertyMapping(keys);
      const sanitized = sanitizeExpression(filter.frontmatterJs, mapping);
      const params = Array.from(mapping.values());
      const fn = new Function(...params, `"use strict"; return ${sanitized};`);
      const values = keys.map((key) => frontmatter[key]);
      if (!fn(...values)) return false;
    } catch {
      return false;
    }
  }

  return true;
}

export function collectAndFilterFiles(
  app: App,
  options: CollectOptions,
): TFile[] {
  const allFiles = app.vault.getMarkdownFiles();
  const inScope = allFiles.filter((file) => matchesScope(file, options));

  if (!options.filter) return inScope;

  return inScope.filter((file) => {
    const frontmatter = getUserFrontmatter(app, file);
    return matchesFilter(file, frontmatter, options.filter!);
  });
}

function applyOperations(
  frontmatter: Frontmatter,
  operations: Operation[],
): { result: Frontmatter; error?: string } {
  let current: Frontmatter = structuredClone(frontmatter) as Frontmatter;

  for (const op of operations) {
    if (op.type === "delete") {
      if (op.deleteMode === "values" && op.valuesToRemove.length > 0) {
        const existing = current[op.key];
        if (Array.isArray(existing)) {
          const removeSet = new Set(op.valuesToRemove);
          const filtered = existing.filter((v) => !removeSet.has(String(v)));
          if (filtered.length === 0) {
            const updated = { ...current };
            delete updated[op.key];
            current = updated;
          } else {
            current = { ...current, [op.key]: filtered };
          }
        }
      } else {
        const updated = { ...current };
        delete updated[op.key];
        current = updated;
      }
    } else if (op.type === "set") {
      if (op.valueType === "list" && op.listMode === "append") {
        const existing = current[op.key];
        const newValues = Array.isArray(op.value) ? op.value : [op.value];
        if (Array.isArray(existing)) {
          current = { ...current, [op.key]: [...existing, ...newValues] };
        } else {
          current = { ...current, [op.key]: newValues };
        }
      } else {
        current = { ...current, [op.key]: op.value };
      }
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
  const files = collectAndFilterFiles(app, options);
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
