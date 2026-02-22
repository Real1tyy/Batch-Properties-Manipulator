import type { FrontmatterDiff } from "@real1ty-obsidian-plugins";
import type { MacroCommand } from "@real1ty-obsidian-plugins";

export type ValueType =
  | "string"
  | "number"
  | "boolean"
  | "list"
  | "date"
  | "datetime"
  | "object"
  | "transform";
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

export type Operation = DeleteOp | SetOp;

export type OperationScope = "folder" | "vault";

export interface FileDiff {
  filePath: string;
  diff: FrontmatterDiff;
}

export interface BaseRun {
  id: string;
  timestamp: Date;
  scope: OperationScope;
  scopePath: string;
  includeSubfolders: boolean;
  fileCount: number;
  macroCommand: MacroCommand;
  undone: boolean;
}

export interface OperationRun extends BaseRun {
  type: "properties";
  diffs: FileDiff[];
}

export interface FileDeleteRun extends BaseRun {
  type: "deleteFiles";
  deletedFilePaths: string[];
}

export interface ReorderRun extends BaseRun {
  type: "reorder";
  reorderedFileCount: number;
}

export type HistoryRun = OperationRun | FileDeleteRun | ReorderRun;

export type PropertyDeleteAction = Omit<DeleteOp, "key">;

export interface ValueFields {
  valueType: ValueType;
  stringValue: string;
  numberValue: string;
  booleanValue: boolean;
  listValues: string[];
  listMode: ListMode;
  objectValue: string;
  transformExpression: string;
}

export interface PropertySetAction extends ValueFields {
  type: "set";
}

export interface PropertyTransformAction {
  type: "transform";
  expression: string;
}

export type PropertyAction =
  | PropertyDeleteAction
  | PropertySetAction
  | PropertyTransformAction;
