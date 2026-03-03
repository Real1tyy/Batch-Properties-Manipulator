import type { FrontmatterDiff } from "@real1ty-obsidian-plugins";
import type { MacroCommand } from "@real1ty-obsidian-plugins";
import { z } from "zod";

export const ValueTypeSchema = z.enum([
  "string",
  "number",
  "boolean",
  "list",
  "date",
  "datetime",
  "object",
  "transform",
]);
export const ListModeSchema = z.enum(["replace", "append"]);
export const DeleteModeSchema = z.enum(["property", "values"]);

export type ValueType = z.infer<typeof ValueTypeSchema>;
export type ListMode = z.infer<typeof ListModeSchema>;
export type DeleteMode = z.infer<typeof DeleteModeSchema>;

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

export const ContentReplaceOpSchema = z.object({
  type: z.literal("contentReplace"),
  find: z.string(),
  replace: z.string(),
  isRegex: z.boolean(),
});

export type ContentReplaceOp = z.infer<typeof ContentReplaceOpSchema>;

export type Operation = DeleteOp | SetOp | ContentReplaceOp;

export type OperationScope = "folder" | "vault";

export interface FileDiff {
  filePath: string;
  diff: FrontmatterDiff;
}

export interface ContentDiff {
  filePath: string;
  replacements: number;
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

export interface ContentReplaceRun extends BaseRun {
  type: "contentReplace";
  contentDiffs: ContentDiff[];
}

export type HistoryRun =
  | OperationRun
  | FileDeleteRun
  | ReorderRun
  | ContentReplaceRun;

export const PropertyDeleteActionSchema = z.object({
  type: z.literal("delete"),
  deleteMode: DeleteModeSchema,
  valuesToRemove: z.array(z.string()),
});

export type PropertyDeleteAction = z.infer<typeof PropertyDeleteActionSchema>;

export const ValueFieldsSchema = z.object({
  valueType: ValueTypeSchema,
  stringValue: z.string(),
  numberValue: z.string(),
  booleanValue: z.boolean(),
  listValues: z.array(z.string()),
  listMode: ListModeSchema,
  objectValue: z.string(),
  transformExpression: z.string(),
});

export type ValueFields = z.infer<typeof ValueFieldsSchema>;

export const PropertySetActionSchema = ValueFieldsSchema.extend({
  type: z.literal("set"),
});

export type PropertySetAction = z.infer<typeof PropertySetActionSchema>;

export const PropertyTransformActionSchema = z.object({
  type: z.literal("transform"),
  expression: z.string(),
});

export type PropertyTransformAction = z.infer<
  typeof PropertyTransformActionSchema
>;

export const PropertyActionSchema = z.discriminatedUnion("type", [
  PropertyDeleteActionSchema,
  PropertySetActionSchema,
  PropertyTransformActionSchema,
]);

export type PropertyAction = z.infer<typeof PropertyActionSchema>;
