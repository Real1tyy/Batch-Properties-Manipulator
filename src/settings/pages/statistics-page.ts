import { generateColors } from "@real1ty-obsidian-plugins";
import type { App } from "obsidian";
import { analyzeProperties } from "../../core/property-analyzer";
import { BpmPieChartBuilder } from "../../utils/chart-utils";
import type { SettingsPage } from "../settings-tab";

export class StatisticsPage implements SettingsPage {
  readonly id = "statistics";
  readonly label = "Statistics";

  private app: App;
  private chartBuilder: BpmPieChartBuilder | null = null;

  constructor(app: App) {
    this.app = app;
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

      this.renderPropertiesTable(containerEl, result.properties);
      this.renderPropertiesChart(containerEl, result.properties);
    } catch {
      loadingEl.setText("Failed to load properties.");
    }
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
}
