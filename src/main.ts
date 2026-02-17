import { Notice, Plugin } from "obsidian";
import { CommandManager } from "./core/commands/command-manager";
import { HistoryStore } from "./core/history-store";
import { registerFolderContextMenu } from "./components/folder-context-menu";
import { BatchPropertiesManipulatorSettingsTab } from "./settings/settings-tab";
import { HistoryModal } from "./components/modals/history-modal";

export default class BatchPropertiesManipulatorPlugin extends Plugin {
  commandManager!: CommandManager;
  historyStore!: HistoryStore;

  async onload(): Promise<void> {
    this.commandManager = new CommandManager();
    this.historyStore = new HistoryStore();

    registerFolderContextMenu(
      this,
      this.app,
      this.commandManager,
      this.historyStore,
    );

    this.addSettingTab(
      new BatchPropertiesManipulatorSettingsTab(this.app, this),
    );

    this.registerCommands();
  }

  onunload(): void {
    // Cleanup if needed
  }

  openHistoryModal(): void {
    new HistoryModal(this.app, this.historyStore, this.commandManager).open();
  }

  private registerCommands(): void {
    this.addCommand({
      id: "undo",
      name: "Undo last batch operation",
      callback: async () => {
        if (!this.commandManager.canUndo()) {
          new Notice("Nothing to undo.");
          return;
        }
        const success = await this.commandManager.undo();
        if (success) {
          new Notice("Batch operation undone.");
        } else {
          new Notice("Undo failed.");
        }
      },
    });

    this.addCommand({
      id: "redo",
      name: "Redo last batch operation",
      callback: async () => {
        if (!this.commandManager.canRedo()) {
          new Notice("Nothing to redo.");
          return;
        }
        const success = await this.commandManager.redo();
        if (success) {
          new Notice("Batch operation redone.");
        } else {
          new Notice("Redo failed.");
        }
      },
    });

    this.addCommand({
      id: "open-history",
      name: "Open operation history",
      callback: () => {
        this.openHistoryModal();
      },
    });
  }
}
