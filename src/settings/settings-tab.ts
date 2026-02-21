import { generateColors, SettingsUIBuilder } from "@real1ty-obsidian-plugins";
import { type App, PluginSettingTab, SecretComponent, Setting } from "obsidian";
import { AI_DEFAULTS } from "../constants";
import { analyzeProperties } from "../core/property-analyzer";
import type { SettingsStore } from "../core/settings-store";
import type { BatchPropertiesManipulatorSettingsSchema } from "../types/settings";
import type BatchPropertiesManipulatorPlugin from "../main";
import { BpmPieChartBuilder } from "../utils/chart-utils";

export class BatchPropertiesManipulatorSettingsTab extends PluginSettingTab {
  private plugin: BatchPropertiesManipulatorPlugin;
  private ui: SettingsUIBuilder<
    typeof BatchPropertiesManipulatorSettingsSchema
  >;
  private chartBuilder: BpmPieChartBuilder | null = null;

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

    this.addPropertiesOverview(containerEl);
    this.addAISettings(containerEl);
    this.addHistorySettings(containerEl);
    this.addConcurrencySettings(containerEl);
    this.addActions(containerEl);
  }

  hide(): void {
    this.chartBuilder?.destroy();
    this.chartBuilder = null;
  }

  private addPropertiesOverview(containerEl: HTMLElement): void {
    new Setting(containerEl).setName("Properties").setHeading();

    new Setting(containerEl)
      .setName("Vault property overview")
      .setDesc("Overview of all frontmatter properties across your vault.")
      .addButton((btn) =>
        btn.setButtonText("Load").onClick(async () => {
          btn.setDisabled(true);
          btn.setButtonText("Loading...");
          try {
            const result = await analyzeProperties(this.app, {
              scope: "vault",
              scopePath: "",
              includeSubfolders: true,
            });

            resultsContainer.empty();

            resultsContainer.createEl("p", {
              cls: "bpm-summary",
              text: `${result.properties.length} properties found across ${result.matchedFileCount} files`,
            });

            this.renderPropertiesTable(resultsContainer, result.properties);
            this.renderPropertiesChart(resultsContainer, result.properties);
          } finally {
            btn.setDisabled(false);
            btn.setButtonText("Load");
          }
        }),
      );

    const resultsContainer = containerEl.createDiv({
      cls: "bpm-settings-properties",
    });
  }

  private renderPropertiesTable(
    container: HTMLElement,
    properties: Array<{
      key: string;
      fileCount: number;
      hasSharedValue: boolean;
      sharedValue: unknown;
    }>,
  ): void {
    const table = container.createEl("table", { cls: "bpm-prop-table" });
    const thead = table.createEl("thead");
    const headerRow = thead.createEl("tr");
    headerRow.createEl("th", { text: "Property" });
    headerRow.createEl("th", { text: "Files" });
    headerRow.createEl("th", { text: "Value" });

    const tbody = table.createEl("tbody");
    for (const prop of properties) {
      const row = tbody.createEl("tr");
      row.createEl("td", { text: prop.key, cls: "bpm-prop-key" });
      row.createEl("td", {
        text: String(prop.fileCount),
        cls: "bpm-prop-count",
      });

      const valueCell = row.createEl("td", { cls: "bpm-prop-value" });
      if (prop.hasSharedValue) {
        valueCell.setText(JSON.stringify(prop.sharedValue));
        valueCell.addClass("bpm-prop-shared");
      } else {
        valueCell.setText("(varies)");
        valueCell.addClass("bpm-prop-varies");
      }
    }
  }

  private renderPropertiesChart(
    container: HTMLElement,
    properties: Array<{ key: string; fileCount: number }>,
  ): void {
    if (properties.length === 0) return;

    const chartSection = container.createDiv({
      cls: "bpm-settings-chart-container",
    });

    const toggleBtn = chartSection.createEl("button", {
      text: "Hide chart",
      cls: "bpm-settings-chart-toggle",
    });

    const chartWrapper = chartSection.createDiv();
    chartWrapper.style.height = "300px";
    const canvas = chartWrapper.createEl("canvas");

    const colors = generateColors(properties.length);
    const chartData = properties.map((prop, i) => ({
      label: prop.key,
      value: prop.fileCount,
      color: colors[i],
    }));

    this.chartBuilder?.destroy();
    this.chartBuilder = new BpmPieChartBuilder(canvas, chartData);
    this.chartBuilder.render();

    toggleBtn.addEventListener("click", () => {
      const isHidden = chartWrapper.style.display === "none";
      chartWrapper.style.display = isHidden ? "" : "none";
      toggleBtn.textContent = isHidden ? "Hide chart" : "Show chart";
    });
  }

  private addAISettings(containerEl: HTMLElement): void {
    new Setting(containerEl).setName("AI Assistant").setHeading();

    new Setting(containerEl)
      .setName("Anthropic API key")
      .setDesc(
        "Select an Anthropic API key from SecretStorage for Claude models. Secrets are stored securely by Obsidian.",
      )
      .addComponent((el) =>
        new SecretComponent(this.app, el)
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
        new SecretComponent(this.app, el)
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
