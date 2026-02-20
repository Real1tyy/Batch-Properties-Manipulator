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
  private state: MinimizedBatchModalState | null = null;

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
