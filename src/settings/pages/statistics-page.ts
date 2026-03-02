import {
  generateColors,
  type SettingsSection,
} from "@real1ty-obsidian-plugins";
import type { App } from "obsidian";
import {
  analyzeProperties,
  formatPropertyValue,
} from "../../core/property-analyzer";
import type { PropertyStat } from "../../core/property-analyzer";
import type { SettingsStore } from "../../core/settings-store";
import {
  BpmPieChartBuilder,
  ChartModal,
  MAX_CHART_LEGEND_ITEMS,
} from "../../utils/chart-utils";
import type { ChartDataItem } from "../../utils/chart-utils";
import { ValueDistributionModal } from "../../components/modals/value-distribution-modal";

export class StatisticsPage implements SettingsSection {
  readonly id = "statistics";
  readonly label = "Statistics";

  private app: App;
  private settingsStore: SettingsStore;
  private chartBuilder: BpmPieChartBuilder | null = null;

  constructor(app: App, settingsStore: SettingsStore) {
    this.app = app;
    this.settingsStore = settingsStore;
  }

  display(containerEl: HTMLElement): void {
    this.loadProperties(containerEl);
  }

  hide(): void {
    this.chartBuilder?.destroy();
    this.chartBuilder = null;
  }

  private async loadProperties(containerEl: HTMLElement): Promise<void> {
    const loadingEl = containerEl.createDiv({
      cls: "bpm-summary",
      text: "Loading properties…",
    });

    try {
      const result = await analyzeProperties(this.app, {
        scope: "vault",
        scopePath: "",
        includeSubfolders: true,
      });

      loadingEl.remove();

      containerEl.createEl("p", {
        cls: "bpm-summary",
        text: `${result.properties.length} properties found across ${result.matchedFileCount} files`,
      });

      this.renderPropertiesTable(
        containerEl,
        result.properties,
        result.matchedFileCount,
      );
      this.renderPropertiesChart(containerEl, result.properties);
    } catch {
      loadingEl.setText("Failed to load properties.");
    }
  }

  private renderPropertiesTable(
    container: HTMLElement,
    properties: PropertyStat[],
    matchedFileCount: number,
  ): void {
    const section = container.createDiv({
      cls: "bpm-settings-chart-container",
    });

    const toggleBtn = section.createEl("button", {
      text: "Hide properties",
      cls: "bpm-settings-chart-toggle",
    });

    const tableWrapper = section.createDiv();

    const table = tableWrapper.createEl("table", { cls: "bpm-prop-table" });
    const thead = table.createEl("thead");
    const headerRow = thead.createEl("tr");
    headerRow.createEl("th", { text: "Property" });
    headerRow.createEl("th", { text: "Files", cls: "bpm-prop-th-files" });
    headerRow.createEl("th", { text: "Value" });

    const tbody = table.createEl("tbody");
    for (const prop of properties) {
      const row = tbody.createEl("tr");
      row.createEl("td", { text: prop.key, cls: "bpm-prop-key" });

      const filePct =
        matchedFileCount > 0
          ? ((prop.fileCount / matchedFileCount) * 100).toFixed(0)
          : "0";
      const filesCell = row.createEl("td", {
        cls: "bpm-prop-count bpm-prop-files",
      });
      filesCell.createSpan({ text: `${prop.fileCount} / ${matchedFileCount}` });
      filesCell.createEl("br");
      filesCell.createSpan({
        text: `(${filePct}%)`,
        cls: "bpm-prop-files-pct",
      });

      const valueCell = row.createEl("td", { cls: "bpm-prop-value" });
      if (prop.hasSharedValue) {
        valueCell.setText(formatPropertyValue(prop.sharedValue));
        valueCell.addClass("bpm-prop-shared");
      } else {
        valueCell.addClass("bpm-prop-varies");
        if (prop.valueDistribution && prop.valueDistribution.length > 0) {
          const mostCommon = prop.valueDistribution[0];
          const pct =
            prop.fileCount > 0
              ? ((mostCommon.count / prop.fileCount) * 100).toFixed(0)
              : "0";
          valueCell.setText(
            `${formatPropertyValue(mostCommon.value)} (${pct}%)`,
          );
          valueCell.addClass("bpm-prop-varies-clickable");
          valueCell.addEventListener("click", () => {
            new ValueDistributionModal(
              this.app,
              prop.key,
              prop.valueDistribution!,
              prop.fileCount,
              this.settingsStore.currentSettings.valueDistributionPageSize,
            ).open();
          });
        } else {
          valueCell.setText("(varies)");
        }
      }
    }

    toggleBtn.addEventListener("click", () => {
      const isHidden = tableWrapper.style.display === "none";
      tableWrapper.style.display = isHidden ? "" : "none";
      toggleBtn.textContent = isHidden ? "Hide properties" : "Show properties";
    });
  }

  private renderPropertiesChart(
    container: HTMLElement,
    properties: Array<{ key: string; fileCount: number }>,
  ): void {
    if (properties.length === 0) return;

    const colors = generateColors(properties.length);
    const chartData: ChartDataItem[] = properties.map((prop, i) => ({
      label: prop.key,
      value: prop.fileCount,
      color: colors[i],
    }));

    const chartSection = container.createDiv({
      cls: "bpm-settings-chart-container",
    });

    const buttonRow = chartSection.createDiv({
      cls: "bpm-settings-chart-buttons",
    });

    const toggleBtn = buttonRow.createEl("button", {
      text: "Hide chart",
      cls: "bpm-settings-chart-toggle",
    });

    const expandBtn = buttonRow.createEl("button", {
      text: "Expand",
      cls: "bpm-settings-chart-toggle",
    });

    const chartWrapper = chartSection.createDiv();
    chartWrapper.style.height = "300px";
    const canvas = chartWrapper.createEl("canvas");

    this.chartBuilder?.destroy();
    this.chartBuilder = new BpmPieChartBuilder(canvas, chartData, {
      maxLabels: MAX_CHART_LEGEND_ITEMS,
    });
    this.chartBuilder.render();

    toggleBtn.addEventListener("click", () => {
      const isHidden = chartWrapper.style.display === "none";
      chartWrapper.style.display = isHidden ? "" : "none";
      expandBtn.style.display = isHidden ? "" : "none";
      toggleBtn.textContent = isHidden ? "Hide chart" : "Show chart";
    });

    expandBtn.addEventListener("click", () => {
      new ChartModal(this.app, chartData).open();
    });
  }
}
