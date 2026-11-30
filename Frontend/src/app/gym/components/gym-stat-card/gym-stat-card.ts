import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

export type GymCardTone = 'purple' | 'peach' | 'blue' | 'amber' | 'mint';

@Component({
  selector: 'app-gym-stat-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <article class="g-kpi-card" [class]="'g-kpi-card tone-' + tone">
      <div class="g-kpi-top">
        <div class="g-kpi-icon">
          <i [class]="icon"></i>
        </div>
        <div class="g-kpi-main">
          <span class="g-kpi-label">{{ label }}</span>
          <strong class="g-kpi-value">{{ value }}</strong>
        </div>
      </div>
      <div class="g-kpi-bottom">
        <span
          class="g-kpi-pill"
          [class.is-positive]="trendType === 'positive'"
          [class.is-negative]="trendType === 'negative'"
          [class.is-neutral]="trendType === 'neutral'"
        >
          @if (trendIcon) {
            <i [class]="trendIcon"></i>
          }
          {{ trendText }}
        </span>
        @if (previousText) {
          <span class="g-kpi-prev">{{ previousText }}</span>
        }
      </div>
    </article>
  `,
  styles: [`
    .g-kpi-card {
      border-radius: 18px;
      padding: 1rem 1.1rem;
      display: flex;
      flex-direction: column;
      gap: 0.7rem;
      border: 1px solid rgba(124, 58, 237, 0.1);
      box-shadow: 0 6px 20px rgba(76, 29, 149, 0.05);
      transition: transform 0.18s ease, box-shadow 0.18s ease;
    }
    .g-kpi-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 24px rgba(76, 29, 149, 0.09);
    }
    .tone-purple { background: linear-gradient(135deg, #f3e8ff 0%, #ede9fe 100%); }
    .tone-peach  { background: linear-gradient(135deg, #fff1eb 0%, #f5ebff 100%); }
    .tone-blue   { background: linear-gradient(135deg, #e0f2fe 0%, #eef2ff 100%); }
    .tone-amber  { background: linear-gradient(135deg, #fff7ed 0%, #fef3c7 100%); }
    .tone-mint   { background: linear-gradient(135deg, #dcfce7 0%, #ecfdf5 100%); }

    .g-kpi-top { display: flex; align-items: center; gap: 0.75rem; }
    .g-kpi-icon {
      width: 44px; height: 44px; border-radius: 13px;
      display: grid; place-items: center; font-size: 1.15rem; flex-shrink: 0;
      background: rgba(255, 255, 255, 0.82);
      box-shadow: 0 3px 10px rgba(15, 23, 42, 0.06);
    }
    .tone-purple .g-kpi-icon { color: #7c3aed; }
    .tone-peach  .g-kpi-icon { color: #ea580c; }
    .tone-blue   .g-kpi-icon { color: #2563eb; }
    .tone-amber  .g-kpi-icon { color: #d97706; }
    .tone-mint   .g-kpi-icon { color: #16a34a; }

    .g-kpi-main { display: flex; flex-direction: column; min-width: 0; }
    .g-kpi-label { font-size: 0.76rem; font-weight: 700; color: #475569; }
    .g-kpi-value { font-size: 1.4rem; font-weight: 800; color: #1e1b4b; line-height: 1.15; letter-spacing: -0.02em; }

    .g-kpi-bottom { display: flex; align-items: center; justify-content: space-between; gap: 0.4rem; flex-wrap: wrap; }
    .g-kpi-pill {
      display: inline-flex; align-items: center; gap: 0.3rem;
      padding: 0.22rem 0.62rem; border-radius: 999px;
      font-size: 0.72rem; font-weight: 700;
      background: rgba(255, 255, 255, 0.78); color: #15803d;
    }
    .g-kpi-pill.is-positive { background: #dcfce7; color: #15803d; }
    .g-kpi-pill.is-negative { background: #fee2e2; color: #b91c1c; }
    .g-kpi-pill.is-neutral  { background: rgba(255, 255, 255, 0.82); color: #475569; }
    .g-kpi-prev { font-size: 0.7rem; color: #64748b; font-weight: 600; }
  `],
})
export class GymStatCardComponent {
  @Input({ required: true }) label = '';
  @Input({ required: true }) value = '';
  @Input() icon = 'fa-solid fa-dumbbell';
  @Input() tone: GymCardTone = 'purple';
  @Input() trendText = '';
  @Input() trendIcon = '';
  @Input() trendType: 'positive' | 'negative' | 'neutral' = 'positive';
  @Input() previousText = '';
}
