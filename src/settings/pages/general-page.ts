import { SettingsUIBuilder } from "@real1ty-obsidian-plugins";
import { SecretComponent, Setting } from "obsidian";
import { AI_DEFAULTS } from "../../constants";
import type { BatchPropertiesManipulatorSettingsSchema } from "../../types/settings";
import type BatchPropertiesManipulatorPlugin from "../../main";
import type { SettingsPage } from "../settings-tab";

export class GeneralSettingsPage implements SettingsPage {
  readonly id = "general";
  readonly label = "General";

  private plugin: BatchPropertiesManipulatorPlugin;
  private ui: SettingsUIBuilder<
    typeof BatchPropertiesManipulatorSettingsSchema
  >;

  constructor(
    plugin: BatchPropertiesManipulatorPlugin,
    ui: SettingsUIBuilder<typeof BatchPropertiesManipulatorSettingsSchema>,
  ) {
    this.plugin = plugin;
    this.ui = ui;
  }

  display(containerEl: HTMLElement): void {
    this.addAISettings(containerEl);
    this.addHistorySettings(containerEl);
    this.addConcurrencySettings(containerEl);
    this.addActions(containerEl);
  }

  private addAISettings(containerEl: HTMLElement): void {
    new Setting(containerEl).setName("AI Assistant").setHeading();

    new Setting(containerEl)
      .setName("Anthropic API key")
      .setDesc(
        "Select an Anthropic API key from SecretStorage for Claude models. Secrets are stored securely by Obsidian.",
      )
      .addComponent((el) =>
        new SecretComponent(this.plugin.app, el)
          .setValue(
            this.plugin.settingsStore.currentSettings.anthropicApiKeySecretName,
          )
          .onChange(async (value) => {
            await this.plugin.settingsStore.updateProperty(
              "anthropicApiKeySecretName",
              value,
            );
          }),
      );

    new Setting(containerEl)
      .setName("OpenAI API key")
      .setDesc(
        "Select an OpenAI API key from SecretStorage for GPT models. Secrets are stored securely by Obsidian.",
      )
      .addComponent((el) =>
        new SecretComponent(this.plugin.app, el)
          .setValue(
            this.plugin.settingsStore.currentSettings.openaiApiKeySecretName,
          )
          .onChange(async (value) => {
            await this.plugin.settingsStore.updateProperty(
              "openaiApiKeySecretName",
              value,
            );
          }),
      );

    new Setting(containerEl)
      .setName("Model")
      .setDesc(
        "Which AI model to use for form filling. Requires the corresponding API key to be configured.",
      )
      .addDropdown((dropdown) => {
        for (const [value, option] of Object.entries(
          AI_DEFAULTS.MODEL_OPTIONS,
        )) {
          dropdown.addOption(value, option.label);
        }
        const savedModel = this.plugin.settingsStore.currentSettings.aiModel;
        const validModel = AI_DEFAULTS.MODEL_OPTIONS[savedModel]
          ? savedModel
          : AI_DEFAULTS.DEFAULT_MODEL;
        dropdown.setValue(validModel);
        dropdown.onChange(async (value) => {
          await this.plugin.settingsStore.updateProperty("aiModel", value);
        });
      });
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
