import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import type { ChartConfiguration } from 'chart.js';
import { ThemeService } from '../../../core/theme/theme.service';
import { DashboardChartConfig } from '../dashboard.models';

Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  DoughnutController,
  ArcElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler,
);

@Component({
  selector: 'app-dashboard-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="flex h-full flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
      <header class="border-b border-slate-200 px-5 py-3.5">
        <h3 class="text-sm font-semibold text-slate-900">{{ title() }}</h3>
        @if (subtitle()) {
          <p class="mt-0.5 text-xs text-slate-500">{{ subtitle() }}</p>
        }
      </header>
      <div class="flex-1 p-4">
        <div [class]="'relative w-full ' + heightClass()">
          <canvas #chartCanvas role="img" [attr.aria-label]="ariaLabel() || title()"></canvas>
        </div>
      </div>
    </article>
  `,
})
export class DashboardChartComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);
  readonly config = input.required<DashboardChartConfig>();
  readonly heightClass = input<string>('h-72');
  readonly ariaLabel = input<string | null>(null);

  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('chartCanvas');
  private readonly destroyRef = inject(DestroyRef);
  private readonly themeService = inject(ThemeService);
  private chartInstance: Chart | null = null;

  constructor() {
    effect(() => {
      const canvasElement = this.canvasRef()?.nativeElement;
      const chartConfig = this.config();
      const isDark = this.themeService.isDark();
      if (!canvasElement) {
        return;
      }
      Chart.defaults.color = isDark ? '#a3a3a3' : '#525252';
      Chart.defaults.borderColor = isDark ? '#292929' : '#e5e5e5';
      this.renderChart(canvasElement, chartConfig);
    });

    this.destroyRef.onDestroy(() => {
      this.destroyChart();
    });
  }

  private renderChart(canvas: HTMLCanvasElement, chartConfig: DashboardChartConfig): void {
    this.destroyChart();

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    this.chartInstance = new Chart(ctx, chartConfig as ChartConfiguration);
  }

  private destroyChart(): void {
    if (this.chartInstance) {
      this.chartInstance.destroy();
      this.chartInstance = null;
    }
  }
}
