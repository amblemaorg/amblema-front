import { Component } from "@angular/core";
import { LineChartComponent } from "../chart-components";
import { Chart, ChartDataset, ChartOptions, ChartType } from "chart.js";
import annotationPlugin from "chartjs-plugin-annotation";

if (Chart && Chart.register && annotationPlugin) {
  Chart.register(annotationPlugin);
}

@Component({
    selector: "line-chart",
    template: `
    <canvas
      baseChart
      [datasets]="lineChartData"
      [labels]="lineChartLabels"
      [options]="lineChartOptions"
      [legend]="lineChartLegend"
      [type]="lineChartType"
      [plugins]="lineChartPlugins"
    >
    </canvas>
  `,
    styleUrls: ["./chartjs-theme.scss"],
    standalone: false
})
export class ChartJSLineChart extends LineChartComponent {
  lineChartData: ChartDataset<"line">[];
  lineChartLabels: string[];
  lineChartOptions: ChartOptions<"line"> | any;
  lineChartLegend = true;
  lineChartType: ChartType = "line";
  lineChartPlugins = [annotationPlugin];

  configChart(): void {
    this.lineChartType = "line";
    const firstColor =
      this.props && this.props.colors && this.props.colors[0]
        ? this.props.colors[0]
        : "#FFF";
    this.lineChartData = [
      {
        label: this.title,
        data: this.data.map((element) => <number>element.value),
        backgroundColor: firstColor,
        borderColor: firstColor,
      },
    ];
    this.lineChartLabels = this.data.map((element) => <string>element.label);
    this.lineChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      elements: {
        line: {
          borderWidth: 4,
          fill: false,
        },
        point: {},
      },
      scales: {},
      plugins: {
        legend: {
          labels: {
            color: "#FFF",
          },
        },
      },
    };
  }

  configMarkers(): void {
    this.lineChartOptions.elements.point = {
      radius: this.markers.show ? 5 : 0,
    };
    this.lineChartData = this.lineChartData.map((dataset) => {
      return {
        ...dataset,
        pointBackgroundColor: this.markers.color,
        pointBorderColor: this.markers.color,
        pointHoverBackgroundColor: this.markers.color,
        pointHoverBorderColor: this.markers.color,
      };
    });
  }

  configXAxis(): void {
    this.lineChartOptions.scales.x = {
      display: true,
      offset: true,
      grid: {
        display: true,
        drawOnChartArea: this.grid.show,
        drawTicks: this.xaxis.ticks,
        color: this.xaxis.color || "#FFF",
        lineWidth: 3,
      },
      ticks: {
        color: this.xaxis.color || "#FFF",
        padding: 10,
      },
    };
  }

  configYAxis(): void {
    const range = this.calculateNumericAxisRange("y", this.yaxis.edgeSpace);
    this.lineChartOptions.scales.y = {
      position: "left",
      offset: true,
      min: 0,
      ...(range && range.max !== undefined ? { max: range.max } : {}),
      grid: {
        display: true,
        drawOnChartArea: this.grid.show || false,
        drawTicks: this.yaxis.ticks || false,
        color: this.yaxis.color || "#FFF",
        lineWidth: 3,
      },
      ticks: {
        display: this.yaxis.ticks || false,
        color: this.yaxis.color || "#FFF",
        padding: 20,
      },
    };
  }

  configGrid(): void {
    // console.log("Method not implemented");
  }

  configAsymptotes(): void {
    const annotations = this.asymptotes.map((asymtote) => {
      const { axis, value, color, title } = asymtote;
      return {
        type: "line",
        scaleID: axis === "x" ? "x" : "y",
        value: value,
        borderColor: color || "#FFF",
        borderWidth: 2,
        borderDash: [12, 12],
        borderDashOffset: 12,
        label: {
          backgroundColor: "rgba(0,0,0,0)",
          content: title || "",
          display: title !== "",
          color: color || "#FFF",
          position: "end",
          yAdjust: -10,
        },
      };
    });
    this.lineChartOptions.plugins.annotation = { annotations };
    const range = this.calculateNumericAxisRange("y", this.yaxis.edgeSpace);
    if (this.lineChartOptions.scales.y && range) {
      if (range.min !== undefined) {
        this.lineChartOptions.scales.y.min = range.min;
      }
      if (range.max !== undefined) {
        this.lineChartOptions.scales.y.max = range.max;
      }
    }
  }
}
