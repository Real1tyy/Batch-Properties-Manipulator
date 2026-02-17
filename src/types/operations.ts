import type { FrontmatterDiff } from "@real1ty-obsidian-plugins";
import type { MacroCommand } from "../core/commands/command";

export interface DeleteOp {
  type: "delete";
  key: string;
}

export interface SetOp {
  type: "set";
  key: string;
  value: unknown;
}

export interface TransformOp {
  type: "transform";
  code: string;
}

export type Operation = DeleteOp | SetOp | TransformOp;

export type OperationScope = "folder" | "vault";

export interface FileDiff {
  filePath: string;
  diff: FrontmatterDiff;
}

export interface OperationRun {
  id: string;
  timestamp: Date;
  scope: OperationScope;
  scopePath: string;
  includeSubfolders: boolean;
  fileCount: number;
  diffs: FileDiff[];
  macroCommand: MacroCommand;
}
