import Chart from "chart.js/auto";

export interface ChartDataItem {
  label: string;
  value: number;
  color: string;
}

export class BpmPieChartBuilder {
  private chart: Chart | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    private data: ChartDataItem[],
  ) {}

  render(): Chart {
    const labels = this.data.map((item) => item.label);
    const values = this.data.map((item) => item.value);
    const colors = this.data.map((item) => item.color);
    const totalValue = values.reduce((sum, val) => sum + val, 0);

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
            position: "right",
            align: "start",
            maxWidth: 350,
            labels: {
              font: { size: 12 },
              padding: 6,
              color: "#ffffff",
              boxWidth: 10,
              boxHeight: 10,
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
