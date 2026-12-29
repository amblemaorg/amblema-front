import { Component } from '@angular/core';
import { Chart, ChartDataset, ChartOptions, ChartType } from 'chart.js';
import annotationPlugin from 'chartjs-plugin-annotation';
import { BarChartComponent } from '../chart-components';

if (Chart && Chart.register && annotationPlugin) {
  Chart.register(annotationPlugin);
}

@Component({
    selector: 'bar-chart',
    template: `
    <canvas
      baseChart
      [datasets]="barChartData"
      [labels]="barChartLabels"
      [options]="barChartOptions"
      [legend]="barChartLegend"
      [type]="barChartType"
      [plugins]="barChartPlugins"
      (chartClick)="onChartClick($event)"
    >
    </canvas>
  `,
    styleUrls: ['./chartjs-theme.scss'],
    standalone: false
})
export class ChartJSBarChart extends BarChartComponent {
  barChartData: ChartDataset<'bar'>[];
  barChartLabels: string[];
  barChartOptions: ChartOptions<'bar'> | any;
  barChartLegend = true;
  barChartType: ChartType = 'bar';
  barChartPlugins = [annotationPlugin];

  onChartClick(e: any): void {
    if (e && e.active && e.active.length > 0) {
      const targetElement = e.active[0];
      const datasetIndex = targetElement.datasetIndex;
      const index = targetElement.index;

      if (this.barChartData && this.barChartData[datasetIndex] && this.barChartLabels) {
        const serie = this.barChartData[datasetIndex].label;
        const label = this.barChartLabels[index];
        const foundItem = (this.data || []).find(
          (element: any) => element.serie === serie && element.label === label
        );
        if (foundItem && typeof window !== 'undefined' && (window as any).onEnvBarClick) {
          (window as any).onEnvBarClick(foundItem);
        }
      }
    }
  }

  configChart(legend?): void {
    this.barChartType = 'bar';
    const seriesArray = this.data.map((element) => <string>element.serie);
    const hasLapses = seriesArray.some((s) => s && s.toLowerCase().includes('lapso'));

    let series: string[];
    if (hasLapses) {
      const allLapses = ['Lapso 1', 'Lapso 2', 'Lapso 3'];
      const set = new Set([...allLapses, ...seriesArray]);
      series = [...set].sort((a, b) => a.localeCompare(b));
    } else {
      const seriesSet = new Set(seriesArray);
      series = [...seriesSet].sort();
    }

    const labelsArray = this.data.map((element) => <string>element.label);
    const labelsSet = new Set(labelsArray); // This remove duplicates labels
    this.barChartLabels = [...labelsSet];

    const defaultColors = ['#00809a', '#2e7d32', '#ef6c00'];
    this.barChartData = series.map((serie, idx) => {
      const data = this.barChartLabels.map((label) => {
        const found = this.data.find(
          (element) => element.serie === serie && element.label === label
        );
        return (found && found.value !== undefined && found.value !== null) ? <number>found.value : null;
      });
      const color = (this.props && this.props.colors && this.props.colors[idx])
        ? this.props.colors[idx]
        : defaultColors[idx % defaultColors.length];

      return {
        data: data,
        label: serie,
        backgroundColor: color,
        borderColor: color,
      };
    });

    if (!legend) {
      legend = {
        labels: {
          color: '#fff',
        },
      };
    } else if (legend.labels && legend.labels.fontColor && !legend.labels.color) {
      legend = {
        ...legend,
        labels: {
          ...legend.labels,
          color: legend.labels.fontColor,
        },
      };
    }

    this.barChartOptions = {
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
        legend,
      },
    };
  }

  configMarkers(): void {
    this.barChartOptions.elements.point = {
      radius: this.markers.show ? 5 : 0,
    };
    this.barChartData = this.barChartData.map((dataset) => {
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
    this.barChartOptions.scales.x = {
      display: true,
      offset: true,
      grid: {
        display: true,
        drawOnChartArea: this.grid.show,
        drawTicks: this.xaxis.ticks,
        color: this.xaxis.color || '#FFF',
        lineWidth: 3,
      },
      ticks: {
        color: this.xaxis.color || '#FFF',
        padding: 10,
      },
    };
  }

  configYAxis(): void {
    const range = this.calculateNumericAxisRange('y', this.yaxis.edgeSpace);
    this.barChartOptions.scales.y = {
      position: 'left',
      offset: true,
      min: 0,
      ...(range && range.max !== undefined ? { max: range.max } : {}),
      grid: {
        display: true,
        drawOnChartArea: this.grid.show || false,
        drawTicks: this.yaxis.ticks || false,
        color: this.yaxis.color || '#FFF',
        lineWidth: 3,
      },
      ticks: {
        display: this.yaxis.ticks || false,
        color: this.yaxis.color || '#FFF',
        padding: 20,
      },
    };
  }

  configGrid(): void {
    // console.log('Method not implemented');
  }

  configAsymptotes(): void {
    const annotations = this.asymptotes.map((asymtote) => {
      const { axis, value, color, title } = asymtote;
      return {
        type: 'line',
        scaleID: axis === 'x' ? 'x' : 'y',
        value: value,
        borderColor: color || '#FFF',
        borderWidth: 2,
        borderDash: [12, 12],
        borderDashOffset: 12,
        label: {
          backgroundColor: 'rgba(0,0,0,0)',
          content: title || '',
          display: title !== '',
          color: color || '#FFF',
          position: 'end',
          yAdjust: -10,
        },
      };
    });
    this.barChartOptions.plugins.annotation = { annotations };
  }
}
