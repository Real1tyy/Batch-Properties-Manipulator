import { Notice } from "obsidian";
import type { App } from "obsidian";
import type { FileFilter } from "../types";
import type { CommandManager } from "./commands/command-manager";
import type { HistoryStore } from "./history-store";
import type { SecretManager } from "./secret-manager";
import type { SettingsStore } from "./settings-store";
import { BatchOperationModal } from "../components/modals/batch-operation-modal";

type ModalMode = "properties" | "deleteFiles";

export interface MinimizedBatchModalState {
  mode: ModalMode;
  folderPath: string;
  includeSubfolders: boolean;
  filter: FileFilter;
  deleteKeys: Array<{
    key: string;
    deleteMode: string;
    valuesToRemove: string[];
  }>;
  setPairs: Array<{
    key: string;
    valueType: string;
    stringValue: string;
    numberValue: string;
    booleanValue: boolean;
    listValues: string[];
    listMode: string;
    objectValue: string;
  }>;
  transformCode: string;
}

class MinimizedBatchModalManagerClass {
  private static readonly MAX_HISTORY = 50;

  private state: MinimizedBatchModalState | null = null;
  private undoStack: MinimizedBatchModalState[] = [];
  private redoStack: MinimizedBatchModalState[] = [];

  saveState(state: MinimizedBatchModalState): void {
    this.state = state;
  }

  getState(): MinimizedBatchModalState | null {
    return this.state;
  }

  hasMinimizedModal(): boolean {
    return this.state !== null;
  }

  clear(): void {
    this.state = null;
    this.clearHistory();
  }

  pushSnapshot(state: MinimizedBatchModalState): void {
    this.undoStack.push(structuredClone(state));
    if (this.undoStack.length > MinimizedBatchModalManagerClass.MAX_HISTORY) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  undo(
    currentState: MinimizedBatchModalState,
  ): MinimizedBatchModalState | null {
    const previous = this.undoStack.pop();
    if (!previous) return null;
    this.redoStack.push(structuredClone(currentState));
    return previous;
  }

  redo(
    currentState: MinimizedBatchModalState,
  ): MinimizedBatchModalState | null {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(structuredClone(currentState));
    return next;
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  clearHistory(): void {
    this.undoStack = [];
    this.redoStack = [];
  }

  restoreModal(
    app: App,
    commandManager: CommandManager,
    historyStore: HistoryStore,
    secretManager: SecretManager,
    settingsStore: SettingsStore,
  ): void {
    const state = this.state;
    if (!state) {
      new Notice("No minimized modal to restore");
      return;
    }

    this.clear();
    const modal = new BatchOperationModal(
      app,
      state.folderPath,
      commandManager,
      historyStore,
      secretManager,
      settingsStore,
    );
    modal.setRestoreState(state);
    modal.open();
  }
}

export const MinimizedBatchModalManager = new MinimizedBatchModalManagerClass();
