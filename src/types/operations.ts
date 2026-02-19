import type { FrontmatterDiff } from "@real1ty-obsidian-plugins";
import type { MacroCommand } from "../core/commands/command";

export type ValueType =
  | "string"
  | "number"
  | "boolean"
  | "list"
  | "date"
  | "datetime"
  | "object";
export type ListMode = "replace" | "append";
export type DeleteMode = "property" | "values";

export interface DeleteOp {
  type: "delete";
  key: string;
  deleteMode: DeleteMode;
  valuesToRemove: string[];
}

export interface SetOp {
  type: "set";
  key: string;
  value: unknown;
  valueType: ValueType;
  listMode: ListMode;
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
  type: "properties";
  id: string;
  timestamp: Date;
  scope: OperationScope;
  scopePath: string;
  includeSubfolders: boolean;
  fileCount: number;
  diffs: FileDiff[];
  macroCommand: MacroCommand;
}

export interface FileDeleteRun {
  type: "deleteFiles";
  id: string;
  timestamp: Date;
  scope: OperationScope;
  scopePath: string;
  includeSubfolders: boolean;
  fileCount: number;
  deletedFilePaths: string[];
  macroCommand: MacroCommand;
}

export type HistoryRun = OperationRun | FileDeleteRun;
