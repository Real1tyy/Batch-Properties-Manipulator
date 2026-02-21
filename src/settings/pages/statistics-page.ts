import { generateColors } from "@real1ty-obsidian-plugins";
import { Modal } from "obsidian";
import type { App } from "obsidian";
import { analyzeProperties } from "../../core/property-analyzer";
import { BpmPieChartBuilder } from "../../utils/chart-utils";
import type { ChartDataItem } from "../../utils/chart-utils";
import type { SettingsPage } from "../settings-tab";

const MAX_CHART_LEGEND_ITEMS = 15;

class ChartModal extends Modal {
  private chartBuilder: BpmPieChartBuilder | null = null;

  constructor(
    app: App,
    private chartData: ChartDataItem[],
  ) {
    super(app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.addClass("bpm-chart-modal");

    const chartWrapper = contentEl.createDiv({
      cls: "bpm-chart-modal-content",
    });
    const canvas = chartWrapper.createEl("canvas");

    const displayData = aggregateChartData(
      this.chartData,
      MAX_CHART_LEGEND_ITEMS,
    );
    this.chartBuilder = new BpmPieChartBuilder(canvas, displayData, {
      fontSize: 14,
    });
    this.chartBuilder.render();
  }

  onClose(): void {
    this.chartBuilder?.destroy();
    this.chartBuilder = null;
    this.contentEl.empty();
  }
}

function aggregateChartData(
  data: ChartDataItem[],
  maxItems: number,
): ChartDataItem[] {
  if (data.length <= maxItems) return data;

  const top = data.slice(0, maxItems);
  const rest = data.slice(maxItems);
  const otherValue = rest.reduce((sum, item) => sum + item.value, 0);

  return [
    ...top,
    {
      label: `Other (${rest.length})`,
      value: otherValue,
      color: "hsl(0, 0%, 60%)",
    },
  ];
}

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
