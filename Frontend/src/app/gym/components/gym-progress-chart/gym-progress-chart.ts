import { CommonModule } from '@angular/common';
import { Component, Input, computed, signal } from '@angular/core';

export interface GymChartSeries {
  label: string;
  color: string;
  unit: string;
  values: number[];
  showCallouts?: boolean;
}

@Component({
  selector: 'app-gym-progress-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="g-chart-wrap">
      <div class="g-chart-legend">
        @for (s of series; track s.label) {
          <span class="g-legend-item">
            <span class="g-legend-dot" [style.background]="s.color"></span>
            {{ s.label }}
          </span>
        }
      </div>

      <div class="g-svg-box">
        <svg viewBox="0 0 560 220" preserveAspectRatio="xMidYMid meet" class="g-svg">
          <!-- Horizontal Gridlines -->
          @for (tick of yTicks(); track tick.y) {
            <line x1="42" [attr.y1]="tick.y" x2="540" [attr.y2]="tick.y" stroke="#e9e5f8" stroke-width="1" />
            <text x="34" [attr.y]="tick.y + 4" text-anchor="end" class="g-axis-text">{{ tick.val }}</text>
          }

          <!-- Series Lines & Points -->
          @for (s of computedSeries(); track s.label) {
            <path [attr.d]="s.path" fill="none" [attr.stroke]="s.color" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />

            @for (pt of s.points; track $index) {
              <circle
                [attr.cx]="pt.x"
                [attr.cy]="pt.y"
                r="5"
                [attr.fill]="s.color"
                stroke="#ffffff"
                stroke-width="2"
                class="g-point"
                (mouseenter)="hovered.set({ label: s.label, xLabel: labels[$index] || '', value: pt.raw + ' ' + s.unit, x: pt.x, y: pt.y })"
                (mouseleave)="hovered.set(null)"
              />

              @if (s.showCallouts) {
                <g [attr.transform]="'translate(' + pt.x + ',' + (pt.y - 16) + ')'">
                  <rect x="-27" y="-12" width="54" height="20" rx="10" fill="#ede9fe" stroke="#c4b5fd" stroke-width="1" />
                  <text x="0" y="2" text-anchor="middle" class="g-callout-text">{{ pt.raw }} {{ s.unit }}</text>
                </g>
              }
            }
          }

          <!-- X Axis Labels -->
          @for (lbl of xPositions(); track $index) {
            <text [attr.x]="lbl.x" y="206" text-anchor="middle" class="g-axis-text">{{ lbl.text }}</text>
          }

          <!-- Hover Tooltip -->
          @if (hovered(); as tip) {
            <g [attr.transform]="'translate(' + clampTipX(tip.x) + ',' + Math.max(24, tip.y - 34) + ')'">
              <rect x="-58" y="-16" width="116" height="30" rx="8" fill="#1e1b4b" opacity="0.95" />
              <text x="0" y="-3" text-anchor="middle" fill="#c4b5fd" font-size="9" font-weight="600">{{ tip.label }} · {{ tip.xLabel }}</text>
              <text x="0" y="9" text-anchor="middle" fill="#ffffff" font-size="10.5" font-weight="800">{{ tip.value }}</text>
            </g>
          }
        </svg>
      </div>
    </div>
  `,
  styles: [`
    .g-chart-wrap { display: flex; flex-direction: column; gap: 0.65rem; width: 100%; }
    .g-chart-legend { display: flex; align-items: center; justify-content: center; gap: 1.15rem; flex-wrap: wrap; }
    .g-legend-item { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.76rem; font-weight: 700; color: #475569; }
    .g-legend-dot { width: 12px; height: 4px; border-radius: 999px; display: inline-block; }
    .g-svg-box { width: 100%; overflow: hidden; }
    .g-svg { width: 100%; height: auto; max-height: 225px; display: block; }
    .g-axis-text { fill: #64748b; font-size: 10.5px; font-weight: 600; }
    .g-callout-text { fill: #5b21b6; font-size: 9.8px; font-weight: 800; }
    .g-point { cursor: pointer; transition: r 0.15s ease; }
    .g-point:hover { r: 7; }
  `],
})
export class GymProgressChartComponent {
  readonly Math = Math;
  @Input() labels: string[] = [];
  @Input() series: GymChartSeries[] = [];

  readonly hovered = signal<{ label: string; xLabel: string; value: string; x: number; y: number } | null>(null);

  readonly bounds = computed(() => {
    const all = this.series.flatMap((s) => s.values);
    if (!all.length) return { min: 0, max: 100 };
    const min = Math.floor(Math.min(...all) - 4);
    const max = Math.ceil(Math.max(...all) + 5);
    return { min: Math.max(0, min), max: Math.max(min + 10, max) };
  });

  readonly yTicks = computed(() => {
    const { min, max } = this.bounds();
    const steps = 4;
    const out: { y: number; val: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const ratio = i / steps;
      const val = Math.round(max - ratio * (max - min));
      const y = Math.round(28 + ratio * 154);
      out.push({ y, val });
    }
    return out;
  });

  readonly xPositions = computed(() => {
    const count = this.labels.length;
    if (!count) return [];
    const startX = 76;
    const endX = 510;
    const span = count > 1 ? (endX - startX) / (count - 1) : 0;
    return this.labels.map((text, idx) => ({
      text,
      x: count === 1 ? (startX + endX) / 2 : Math.round(startX + idx * span),
    }));
  });

  readonly computedSeries = computed(() => {
    const { min, max } = this.bounds();
    const xs = this.xPositions();
    return this.series.map((s) => {
      const points = s.values.map((raw, idx) => {
        const x = xs[idx]?.x ?? 76;
        const norm = (raw - min) / Math.max(1, max - min);
        const y = Math.round(182 - norm * 154);
        return { x, y, raw };
      });
      const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
      return { ...s, points, path };
    });
  });

  clampTipX(x: number): number {
    return Math.min(490, Math.max(70, x));
  }
}
