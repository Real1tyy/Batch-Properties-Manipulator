import { Modal } from "obsidian";
import type { App } from "obsidian";
import Chart from "chart.js/auto";

export interface ChartDataItem {
  label: string;
  value: number;
  color: string;
}

export interface BpmPieChartOptions {
  maxLabels?: number;
  legendPosition?: "right" | "bottom";
  fontSize?: number;
}

export class BpmPieChartBuilder {
  private chart: Chart | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    private data: ChartDataItem[],
    private options: BpmPieChartOptions = {},
  ) {}

  render(): Chart {
    const { maxLabels, legendPosition = "right", fontSize = 12 } = this.options;

    const limitedData = maxLabels ? this.data.slice(0, maxLabels) : this.data;
    const labels = limitedData.map((item) => item.label);
    const values = limitedData.map((item) => item.value);
    const colors = limitedData.map((item) => item.color);
    const totalValue = this.data.reduce((sum, item) => sum + item.value, 0);

    const existingChart = Chart.getChart(this.canvas);
    if (existingChart) {
      existingChart.destroy();
    }

    this.chart = new Chart(this.canvas, {
      type: "pie",
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: colors,
            borderWidth: 2,
            borderColor: "#ffffff",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: { left: 20, right: 20 },
        },
        plugins: {
          legend: {
            position: legendPosition,
            align: "start",
            maxWidth: 350,
            labels: {
              font: { size: fontSize },
              padding: fontSize <= 12 ? 6 : 8,
              color: "#ffffff",
              boxWidth: fontSize <= 12 ? 10 : 12,
              boxHeight: fontSize <= 12 ? 10 : 12,
              generateLabels: (chart) => {
                return (
                  chart.data.labels?.map((label, i) => {
                    const value = chart.data.datasets[0].data[i] as number;
                    const percentage =
                      totalValue > 0
                        ? ((value / totalValue) * 100).toFixed(1)
                        : "0.0";
                    const labelText = `${String(label)} (${percentage}%)`;
                    return {
                      text:
                        labelText.length > 35
                          ? `${labelText.substring(0, 32)}...`
                          : labelText,
                      fillStyle: (
                        chart.data.datasets[0].backgroundColor as string[]
                      )[i],
                      fontColor: "#ffffff",
                      hidden: false,
                      index: i,
                    };
                  }) || []
                );
              },
            },
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const value = context.parsed;
                const percentage =
                  totalValue > 0
                    ? ((value / totalValue) * 100).toFixed(1)
                    : "0.0";
                return `${context.label}: ${value} files (${percentage}%)`;
              },
            },
          },
        },
      },
    });

    return this.chart;
  }

  destroy(): void {
    const existingChart = this.chart ?? Chart.getChart(this.canvas);
    if (existingChart) {
      existingChart.destroy();
    }
    this.chart = null;
  }
}

export const MAX_CHART_LEGEND_ITEMS = 15;

export function aggregateChartData(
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

export class ChartModal extends Modal {
  private chartBuilder: BpmPieChartBuilder | null = null;

  constructor(
    app: App,
    private chartData: ChartDataItem[],
    private title?: string,
  ) {
    super(app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.addClass("bpm-chart-modal");

    if (this.title) {
      contentEl.createEl("h3", { text: this.title });
    }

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
