import { Modal } from "obsidian";
import type { App } from "obsidian";
import { generateColors } from "@real1ty-obsidian-plugins";
import { formatPropertyValue } from "../../core/property-analyzer";
import type { ValueDistributionEntry } from "../../core/property-analyzer";
import {
  BpmPieChartBuilder,
  ChartModal,
  aggregateChartData,
  MAX_CHART_LEGEND_ITEMS,
} from "../../utils/chart-utils";
import type { ChartDataItem } from "../../utils/chart-utils";

export class ValueDistributionModal extends Modal {
  private chartBuilder: BpmPieChartBuilder | null = null;

  constructor(
    app: App,
    private propertyKey: string,
    private distribution: ValueDistributionEntry[],
    private totalCount: number,
    private pageSize: number = 10,
  ) {
    super(app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.addClass("bpm-value-distribution-modal");

    contentEl.createEl("h3", {
      text: `Value distribution: ${this.propertyKey}`,
    });

    this.renderTable(contentEl);
    this.renderChart(contentEl);
  }

  private renderTable(container: HTMLElement): void {
    const tableWrapper = container.createDiv();
    let visibleCount = Math.min(this.pageSize, this.distribution.length);

    const renderRows = () => {
      tableWrapper.empty();

      const table = tableWrapper.createEl("table", { cls: "bpm-prop-table" });
      const thead = table.createEl("thead");
      const headerRow = thead.createEl("tr");
      headerRow.createEl("th", { text: "Value" });
      headerRow.createEl("th", { text: "Count" });
      headerRow.createEl("th", { text: "%" });

      const tbody = table.createEl("tbody");
      const visible = this.distribution.slice(0, visibleCount);
      for (const entry of visible) {
        const row = tbody.createEl("tr");
        row.createEl("td", {
          text: formatPropertyValue(entry.value),
          cls: "bpm-prop-value",
        });
        row.createEl("td", {
          text: String(entry.count),
          cls: "bpm-prop-count",
        });
        const pct =
          this.totalCount > 0
            ? ((entry.count / this.totalCount) * 100).toFixed(1)
            : "0.0";
        row.createEl("td", { text: `${pct}%`, cls: "bpm-prop-count" });
      }

      if (visibleCount < this.distribution.length) {
        const remaining = this.distribution.length - visibleCount;
        const loadMoreBtn = tableWrapper.createEl("button", {
          text: `Load more (${remaining} remaining)`,
          cls: "bpm-btn bpm-btn-load-more",
        });
        loadMoreBtn.addEventListener("click", () => {
          visibleCount = Math.min(
            visibleCount + this.pageSize,
            this.distribution.length,
          );
          renderRows();
        });
      }
    };

    renderRows();
  }

  private renderChart(container: HTMLElement): void {
    const colors = generateColors(this.distribution.length);
    const chartData: ChartDataItem[] = this.distribution.map((entry, i) => ({
      label: formatPropertyValue(entry.value),
      value: entry.count,
      color: colors[i],
    }));

    const expandBtn = container.createEl("button", {
      text: "Expand chart",
      cls: "bpm-settings-chart-toggle",
    });
    expandBtn.addEventListener("click", () => {
      new ChartModal(
        this.app,
        chartData,
        `Value distribution: ${this.propertyKey}`,
      ).open();
    });

    const chartWrapper = container.createDiv({ cls: "bpm-distribution-chart" });
    const canvas = chartWrapper.createEl("canvas");

    const displayData = aggregateChartData(chartData, MAX_CHART_LEGEND_ITEMS);
    this.chartBuilder = new BpmPieChartBuilder(canvas, displayData, {
      fontSize: 14,
      legendPosition: "bottom",
    });
    this.chartBuilder.render();
  }

  onClose(): void {
    this.chartBuilder?.destroy();
    this.chartBuilder = null;
    this.contentEl.empty();
  }
}
