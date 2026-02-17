import { PluginSettingTab, Setting } from "obsidian";
import type { App } from "obsidian";
import type BatchPropertiesManipulatorPlugin from "../main";

export class BatchPropertiesManipulatorSettingsTab extends PluginSettingTab {
  private plugin: BatchPropertiesManipulatorPlugin;

  constructor(app: App, plugin: BatchPropertiesManipulatorPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "Batch Properties Manipulator" });

    new Setting(containerEl)
      .setName("Open history")
      .setDesc("View and undo previous batch operations.")
      .addButton((btn) =>
        btn.setButtonText("Open History").onClick(() => {
          this.plugin.openHistoryModal();
        }),
      );

    new Setting(containerEl)
      .setName("Clear history")
      .setDesc("Remove all recorded operations from this session.")
      .addButton((btn) =>
        btn
          .setButtonText("Clear")
          .setWarning()
          .onClick(() => {
            this.plugin.historyStore.clear();
            this.plugin.commandManager.clearHistory();
          }),
      );
  }
}
