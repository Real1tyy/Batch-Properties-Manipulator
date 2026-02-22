import type { FileFilter } from "./filter";
import type {
  PropertyAction,
  PropertySetAction,
  ValueFields,
} from "./operations";

export type ModalMode = "properties" | "deleteFiles" | "orderProperties";

export type SetPairState = ValueFields & { key: string };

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
}
