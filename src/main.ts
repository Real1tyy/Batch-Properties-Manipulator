import { Notice, Plugin } from "obsidian";
import type { Subscription } from "rxjs";
import { CommandManager } from "./core/commands/command-manager";
import { HistoryStore } from "./core/history-store";
import { SecretManager } from "./core/secret-manager";
import { SettingsStore } from "./core/settings-store";
import { MinimizedBatchModalManager } from "./core/minimized-modal-manager";
import { PLUGIN_ID } from "./constants";
import { registerFolderContextMenu } from "./components/folder-context-menu";
import { BatchPropertiesManipulatorSettingsTab } from "./settings/settings-tab";
import { BatchOperationModal } from "./components/modals/batch-operation-modal";
import { HistoryModal } from "./components/modals/history-modal";

export default class BatchPropertiesManipulatorPlugin extends Plugin {
  commandManager!: CommandManager;
  historyStore!: HistoryStore;
  secretManager!: SecretManager;
  settingsStore!: SettingsStore;
  private subscription: Subscription | null = null;

  async onload(): Promise<void> {
    this.settingsStore = new SettingsStore(this);
    await this.settingsStore.loadSettings();

    this.secretManager = new SecretManager(this.app);

    const { historyLimit } = this.settingsStore.currentSettings;
    this.commandManager = new CommandManager(historyLimit);
    this.historyStore = new HistoryStore(historyLimit);

    this.subscription = this.settingsStore.settings$.subscribe((settings) => {
      this.commandManager.setMaxHistorySize(settings.historyLimit);
      this.historyStore.setLimit(settings.historyLimit);
    });

    registerFolderContextMenu(
      this,
      this.app,
      this.commandManager,
      this.historyStore,
      this.secretManager,
      this.settingsStore,
    );

    (
      this.app.workspace as unknown as {
        registerHoverLinkSource: (
          id: string,
          info: { display: string; defaultMod: boolean },
        ) => void;
      }
    ).registerHoverLinkSource(PLUGIN_ID, {
      display: "Batch Properties Manipulator",
      defaultMod: true,
    });

    this.addSettingTab(
      new BatchPropertiesManipulatorSettingsTab(
        this.app,
        this,
        this.settingsStore,
      ),
    );

    this.registerCommands();
  }

  onunload(): void {
    this.subscription?.unsubscribe();
    this.subscription = null;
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

    this.addCommand({
      id: "open-batch-operations",
      name: "Open batch operations",
      callback: () => {
        new BatchOperationModal(
          this.app,
          "",
          this.commandManager,
          this.historyStore,
          this.secretManager,
          this.settingsStore,
        ).open();
      },
    });

    this.addCommand({
      id: "restore-minimized-modal",
      name: "Restore minimized batch operations modal",
      checkCallback: (checking: boolean) => {
        if (MinimizedBatchModalManager.hasMinimizedModal()) {
          if (!checking) {
            MinimizedBatchModalManager.restoreModal(
              this.app,
              this.commandManager,
              this.historyStore,
              this.secretManager,
              this.settingsStore,
            );
          }
          return true;
        }
        return false;
      },
    });
  }
}
