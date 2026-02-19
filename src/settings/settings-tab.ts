import { SettingsUIBuilder } from "@real1ty-obsidian-plugins";
import { type App, PluginSettingTab, Setting } from "obsidian";
import type { SettingsStore } from "../core/settings-store";
import type { BatchPropertiesManipulatorSettingsSchema } from "../types/settings";
import type BatchPropertiesManipulatorPlugin from "../main";

export class BatchPropertiesManipulatorSettingsTab extends PluginSettingTab {
  private plugin: BatchPropertiesManipulatorPlugin;
  private ui: SettingsUIBuilder<
    typeof BatchPropertiesManipulatorSettingsSchema
  >;

  constructor(
    app: App,
    plugin: BatchPropertiesManipulatorPlugin,
    settingsStore: SettingsStore,
  ) {
    super(app, plugin);
    this.plugin = plugin;
    this.ui = new SettingsUIBuilder(settingsStore);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    this.addHistorySettings(containerEl);
    this.addConcurrencySettings(containerEl);
    this.addActions(containerEl);
  }

  private addHistorySettings(containerEl: HTMLElement): void {
    new Setting(containerEl).setName("History").setHeading();

    this.ui.addSlider(containerEl, {
      key: "historyLimit",
      name: "History limit",
      desc: "Maximum number of batch operations to keep in history (1–100)",
      min: 1,
      max: 100,
      step: 1,
    });
  }

  private addConcurrencySettings(containerEl: HTMLElement): void {
    new Setting(containerEl).setName("Concurrency").setHeading();

    this.ui.addSlider(containerEl, {
      key: "propertyConcurrency",
      name: "Property edit concurrency",
      desc: "Number of files to process in parallel during property edits (1–20)",
      min: 1,
      max: 20,
      step: 1,
    });

    this.ui.addSlider(containerEl, {
      key: "deletionConcurrency",
      name: "File deletion concurrency",
      desc: "Number of files to delete in parallel (1–20)",
      min: 1,
      max: 20,
      step: 1,
    });
  }

  private addActions(containerEl: HTMLElement): void {
    new Setting(containerEl).setName("Actions").setHeading();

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
