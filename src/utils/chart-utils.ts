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
