import { Notice } from "obsidian";
import type {
  Operation,
  OperationScope,
  PropertyAction,
  PropertySetAction,
  SetPairState,
  ContentReplacePair,
  FileFilter,
} from "../types";
import type { CollectOptions } from "./executor";
import { VALUE_TYPE_CONFIG } from "./value-type-config";

export interface FormOperationState {
  folderPath: string;
  includeSubfolders: boolean;
  filter: FileFilter;
  propertyActions: Map<string, PropertyAction>;
  setPairs: SetPairState[];
  contentReplacePairs?: ContentReplacePair[];
}

export function buildCollectOptions(state: FormOperationState): CollectOptions {
  const trimmed = state.folderPath.trim();
  const scope: OperationScope = trimmed && trimmed !== "/" ? "folder" : "vault";
  return {
    scope,
    scopePath: state.folderPath,
    includeSubfolders: state.includeSubfolders,
    filter: state.filter,
  };
}

export function resolveSetActionValue(
  key: string,
  action: PropertySetAction,
): unknown {
  try {
    return VALUE_TYPE_CONFIG[action.valueType].resolve(action);
  } catch {
    new Notice(`Invalid JSON for property "${key}". Skipping.`);
    return undefined;
  }
}

export function buildOperations(state: FormOperationState): Operation[] {
  const ops: Operation[] = [];

  // 1. Property actions from the analysis table: deletes first, then sets
  for (const [key, action] of state.propertyActions) {
    if (action.type === "delete") {
      ops.push({
        type: "delete",
        key,
        deleteMode: action.deleteMode,
        valuesToRemove: action.valuesToRemove.filter((v) => v.trim() !== ""),
      });
    }
  }
  for (const [key, action] of state.propertyActions) {
    if (action.type === "set") {
      const value = resolveSetActionValue(key, action);
      if (value === undefined) continue;
      ops.push({
        type: "set",
        key,
        value,
        valueType: action.valueType,
        listMode: action.listMode,
      });
    } else if (action.type === "transform") {
      ops.push({
        type: "set",
        key,
        value: action.expression,
        valueType: "transform",
        listMode: "replace",
      });
    }
  }

  // 2. Add new properties section
  for (const pair of state.setPairs) {
    const trimmedKey = pair.key.trim();
    if (!trimmedKey) continue;

    if (pair.valueType === "transform") {
      if (pair.transformExpression.trim()) {
        ops.push({
          type: "set",
          key: trimmedKey,
          value: pair.transformExpression,
          valueType: "transform",
          listMode: "replace",
        });
      }
      continue;
    }

    let value: unknown;
    try {
      value = VALUE_TYPE_CONFIG[pair.valueType].resolve(pair);
    } catch {
      new Notice(`Invalid JSON for property "${trimmedKey}". Skipping.`);
      continue;
    }

    ops.push({
      type: "set",
      key: trimmedKey,
      value,
      valueType: pair.valueType,
      listMode: pair.listMode,
    });
  }

  // 3. Content replacement operations
  if (state.contentReplacePairs) {
    for (const pair of state.contentReplacePairs) {
      if (!pair.find.trim()) continue;
      ops.push({
        type: "contentReplace",
        find: pair.find,
        replace: pair.replace,
        isRegex: pair.isRegex,
      });
    }
  }

  return ops;
}
