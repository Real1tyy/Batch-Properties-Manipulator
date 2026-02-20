import type { App, Plugin } from "obsidian";
import { TFolder } from "obsidian";
import type { CommandManager } from "../core/commands/command-manager";
import type { HistoryStore } from "../core/history-store";
import type { SecretManager } from "../core/secret-manager";
import type { SettingsStore } from "../core/settings-store";
import { BatchOperationModal } from "./modals/batch-operation-modal";

export function registerFolderContextMenu(
  plugin: Plugin,
  app: App,
  commandManager: CommandManager,
  historyStore: HistoryStore,
  secretManager: SecretManager,
  settingsStore: SettingsStore,
): void {
  plugin.registerEvent(
    app.workspace.on("file-menu", (menu, file) => {
      if (file instanceof TFolder) {
        const folderPath = file.path;
        menu.addItem((item) =>
          item
            .setTitle("Bulk Edit Properties")
            .setIcon("pencil")
            .onClick(() =>
              new BatchOperationModal(
                app,
                folderPath,
                commandManager,
                historyStore,
                secretManager,
                settingsStore,
              ).open(),
            ),
        );
      }
    }),
  );
}
