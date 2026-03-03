import { z } from "zod";
import type { FileFilter } from "./filter";
import {
  type PropertyAction,
  type PropertySetAction,
  ContentReplaceOpSchema,
  ValueFieldsSchema,
} from "./operations";

export type ModalMode =
  | "properties"
  | "deleteFiles"
  | "orderProperties"
  | "editContent";

export const SetPairStateSchema = ValueFieldsSchema.extend({
  key: z.string(),
});

export type SetPairState = z.infer<typeof SetPairStateSchema>;

export function createDefaultSetPair(): SetPairState {
  return {
    key: "",
    valueType: "string",
    stringValue: "",
    numberValue: "",
    booleanValue: false,
    listValues: [""],
    listMode: "replace",
    objectValue: "",
    transformExpression: "",
  };
}

export function createDefaultSetAction(): PropertySetAction {
  return {
    type: "set",
    valueType: "string",
    stringValue: "",
    numberValue: "",
    booleanValue: false,
    listValues: [""],
    listMode: "replace",
    objectValue: "",
    transformExpression: "",
  };
}

export const ContentReplacePairSchema = ContentReplaceOpSchema.pick({
  find: true,
  replace: true,
  isRegex: true,
});

export type ContentReplacePair = z.infer<typeof ContentReplacePairSchema>;

export function createDefaultContentReplacePair(): ContentReplacePair {
  return { find: "", replace: "", isRegex: false };
}

export interface MinimizedBatchModalState {
  mode: ModalMode;
  folderPath: string;
  includeSubfolders: boolean;
  filter: FileFilter;
  deleteKeys?: Array<{
    key: string;
    deleteMode: string;
    valuesToRemove: string[];
  }>;
  propertyActions?: Array<{ key: string; action: PropertyAction }>;
  setPairs: SetPairState[];
  contentReplacePairs?: ContentReplacePair[];
  aiPromptText?: string;
  selectedPromptIds?: string[];
}
