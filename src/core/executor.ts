import type { App, TFile } from "obsidian";
import {
  getUserFrontmatter,
  compareFrontmatter,
  buildPropertyMapping,
  sanitizeExpression,
} from "@real1ty-obsidian-plugins";
import type { Frontmatter } from "@real1ty-obsidian-plugins";
import type {
  Operation,
  FileDiff,
  ContentDiff,
  ContentReplaceOp,
  OperationScope,
  FileFilter,
} from "../types";
import { MacroCommand } from "@real1ty-obsidian-plugins";
import { EditFrontmatterCommand } from "./commands/edit-frontmatter-command";
import { EditContentCommand } from "./commands/edit-content-command";
import { evaluateTransformExpression } from "./transform-expression-evaluator";

function arraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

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
  contentDiffs: ContentDiff[];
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

function matchesSyncFilters(
  file: TFile,
  frontmatter: Frontmatter,
  filter: FileFilter,
): boolean {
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

function matchesContentFilter(content: string, contentJs: string): boolean {
  try {
    const fn = new Function(
      "includes",
      "startsWith",
      "endsWith",
      "matches",
      "content",
      `"use strict"; return ${contentJs};`,
    );
    return !!fn(
      (s: string) => content.includes(s),
      (s: string) => content.startsWith(s),
      (s: string) => content.endsWith(s),
      (r: RegExp) => r.test(content),
      content,
    );
  } catch {
    return false;
  }
}

export async function collectAndFilterFiles(
  app: App,
  options: CollectOptions,
): Promise<TFile[]> {
  const allFiles = app.vault.getMarkdownFiles();
  const inScope = allFiles.filter((file) => matchesScope(file, options));

  if (!options.filter) return inScope;

  const filter = options.filter;
  const syncMatched = inScope.filter((file) => {
    const frontmatter = getUserFrontmatter(app, file);
    return matchesSyncFilters(file, frontmatter, filter);
  });

  if (!filter.contentJs.trim()) return syncMatched;

  const results: TFile[] = [];
  for (const file of syncMatched) {
    const content = await app.vault.cachedRead(file);
    if (matchesContentFilter(content, filter.contentJs)) {
      results.push(file);
    }
  }
  return results;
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
      if (op.valueType === "transform") {
        const exprResult = evaluateTransformExpression(
          op.value as string,
          current,
        );
        if (!exprResult.success) {
          return { result: current, error: exprResult.error };
        }
        current = { ...current, [op.key]: exprResult.value };
      } else if (op.valueType === "list" && op.listMode === "append") {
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
    }
  }

  return { result: current };
}

const FRONTMATTER_REGEX = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/;

function splitFrontmatterAndBody(content: string): {
  frontmatter: string;
  body: string;
} {
  const match = FRONTMATTER_REGEX.exec(content);
  if (!match) return { frontmatter: "", body: content };
  return { frontmatter: match[0], body: content.slice(match[0].length) };
}

function applyContentReplacements(
  body: string,
  ops: ContentReplaceOp[],
): { result: string; replacementCount: number; error?: string } {
  let current = body;
  let totalCount = 0;

  for (const op of ops) {
    if (op.isRegex) {
      let regex: RegExp;
      try {
        regex = new RegExp(op.find, "g");
      } catch (e) {
        return {
          result: current,
          replacementCount: totalCount,
          error: `Invalid regex "${op.find}": ${e instanceof Error ? e.message : String(e)}`,
        };
      }
      const before = current;
      current = current.replace(regex, op.replace);
      if (current !== before) totalCount++;
    } else {
      if (current.includes(op.find)) {
        current = current.split(op.find).join(op.replace);
        totalCount++;
      }
    }
  }

  return { result: current, replacementCount: totalCount };
}

export async function executeOperations(
  app: App,
  options: ExecuteOptions,
): Promise<ExecuteResult> {
  const files = await collectAndFilterFiles(app, options);
  const macro = new MacroCommand();
  const diffs: FileDiff[] = [];
  const contentDiffs: ContentDiff[] = [];
  const errors: Array<{ filePath: string; error: string }> = [];

  const propertyOps = options.operations.filter(
    (op): op is Exclude<Operation, ContentReplaceOp> =>
      op.type !== "contentReplace",
  );
  const contentOps = options.operations.filter(
    (op): op is ContentReplaceOp => op.type === "contentReplace",
  );

  for (const file of files) {
    // Property operations
    if (propertyOps.length > 0) {
      const before = getUserFrontmatter(app, file);
      const { result: after, error } = applyOperations(before, propertyOps);

      if (error) {
        errors.push({ filePath: file.path, error });
      } else {
        const diff = compareFrontmatter(before, after);
        if (diff.hasChanges) {
          diffs.push({ filePath: file.path, diff });
          macro.addCommand(
            new EditFrontmatterCommand(app, file, before, after),
          );
        }
      }
    }

    // Content replacement operations
    if (contentOps.length > 0) {
      const fullContent = await app.vault.cachedRead(file);
      const { frontmatter, body } = splitFrontmatterAndBody(fullContent);
      const {
        result: newBody,
        replacementCount,
        error,
      } = applyContentReplacements(body, contentOps);

      if (error) {
        errors.push({ filePath: file.path, error });
      } else if (newBody !== body) {
        const newContent = frontmatter + newBody;
        contentDiffs.push({
          filePath: file.path,
          replacements: replacementCount,
        });
        macro.addCommand(
          new EditContentCommand(app, file, fullContent, newContent),
        );
      }
    }
  }

  return {
    macroCommand: macro,
    diffs,
    contentDiffs,
    fileCount: files.length,
    errors,
  };
}

export async function executeReorder(
  app: App,
  files: TFile[],
  desiredOrder: string[],
): Promise<ExecuteResult> {
  const macro = new MacroCommand();
  const diffs: FileDiff[] = [];
  const contentDiffs: ContentDiff[] = [];
  const errors: Array<{ filePath: string; error: string }> = [];

  for (const file of files) {
    const before = getUserFrontmatter(app, file);
    const beforeKeys = Object.keys(before);

    const reordered: Frontmatter = {};

    for (const key of desiredOrder) {
      if (key in before) {
        reordered[key] = before[key];
      }
    }

    for (const key of beforeKeys) {
      if (!(key in reordered)) {
        reordered[key] = before[key];
      }
    }

    const reorderedKeys = Object.keys(reordered);

    if (!arraysEqual(beforeKeys, reorderedKeys)) {
      macro.addCommand(
        new EditFrontmatterCommand(app, file, before, reordered),
      );
    }
  }

  return {
    macroCommand: macro,
    diffs,
    contentDiffs,
    fileCount: files.length,
    errors,
  };
}
