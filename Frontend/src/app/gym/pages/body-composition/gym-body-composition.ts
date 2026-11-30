import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';

import { GymStatCardComponent } from '../../components/gym-stat-card/gym-stat-card';
import { GymProgressService } from '../../services/gym-progress.service';

@Component({
  selector: 'app-gym-body-composition',
  standalone: true,
  imports: [CommonModule, GymStatCardComponent],
  template: `
    <div class="gbc-page">
      <!-- Core Body Composition KPIs -->
      <section class="gbc-kpi-grid">
        <app-gym-stat-card label="Weight" [value]="latest().weightKg + ' kg'" icon="fa-solid fa-weight-scale" tone="purple" trendText="Current" />
        <app-gym-stat-card label="Body Fat %" [value]="latest().bodyFatPct + ' %'" icon="fa-solid fa-fire-flame-curved" tone="peach" trendText="Estimated" />
        <app-gym-stat-card label="Muscle Mass" [value]="latest().muscleMassKg + ' kg'" icon="fa-solid fa-dumbbell" tone="blue" trendText="Skeletal" />
        <app-gym-stat-card label="Lean Body Mass" [value]="leanBodyMass() + ' kg'" icon="fa-solid fa-person" tone="mint" trendText="Calculated" />
        <app-gym-stat-card label="BMI" [value]="'' + latest().bmi" icon="fa-solid fa-heart-pulse" tone="amber" trendText="Normal Range" />
      </section>

      <!-- Medical Disclaimer Notice -->
      <div class="gbc-notice">
        <i class="fa-solid fa-circle-info"></i>
        <span>
          @if (latest().verifiedMedicalData) {
            Composition readings are verified from an in-gym InBody scan.
          } @else {
            Visceral Fat ({{ latest().visceralFat ?? 'N/A' }}) and Body Water ({{ latest().bodyWaterPct ?? 'N/A' }}%) shown below are self-logged estimates — not medically verified until synced with a clinical scan.
          }
        </span>
      </div>

      <!-- Composition Split + 8-Point Measurements -->
      <div class="gbc-grid">
        <div class="g-card">
          <div class="g-card-head">
            <h3><i class="fa-solid fa-chart-pie"></i> Composition Breakdown</h3>
          </div>
          <div class="gbc-bars">
            <div class="gbc-bar-item">
              <div class="gbc-bar-label"><span>Lean Body Mass</span><strong>{{ leanBodyMass() }} kg ({{ leanPct() }}%)</strong></div>
              <div class="g-progress-track"><div class="g-progress-fill is-green" [style.width.%]="leanPct()"></div></div>
            </div>
            <div class="gbc-bar-item">
              <div class="gbc-bar-label"><span>Body Fat Mass</span><strong>{{ fatMass() }} kg ({{ latest().bodyFatPct }}%)</strong></div>
              <div class="g-progress-track"><div class="g-progress-fill" [style.width.%]="latest().bodyFatPct"></div></div>
            </div>
            @if (latest().bodyWaterPct) {
              <div class="gbc-bar-item">
                <div class="gbc-bar-label"><span>Body Water (Unverified Estimate)</span><strong>{{ latest().bodyWaterPct }}%</strong></div>
                <div class="g-progress-track"><div class="g-progress-fill is-blue" [style.width.%]="latest().bodyWaterPct"></div></div>
              </div>
            }
          </div>
        </div>

        <!-- All 8 Body Measurements Comparison -->
        <div class="g-card">
          <div class="g-card-head">
            <h3><i class="fa-solid fa-ruler-combined"></i> Full Body Measurements (cm)</h3>
            <span class="g-pill">Latest vs Baseline</span>
          </div>
          <div class="gbc-measure-grid">
            @for (m of allEightMetrics(); track m.label) {
              <div class="gbc-measure-tile">
                <span>{{ m.label }}</span>
                <strong>{{ m.current }} cm</strong>
                <small [class.is-up]="m.delta > 0">{{ m.delta > 0 ? '+' : '' }}{{ m.delta }} cm</small>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- Progress Photo Gallery -->
      <div class="g-card">
        <div class="g-card-head">
          <h3><i class="fa-regular fa-images"></i> Progress Photo Gallery</h3>
        </div>
        <div class="gbc-gallery">
          @for (ph of photos(); track ph.id) {
            <figure class="gbc-photo">
              <img [src]="ph.imageUrl" [alt]="ph.label" />
              <figcaption>
                <strong>{{ ph.label }}</strong>
                <span>{{ ph.date | date: 'mediumDate' }} · {{ ph.weightKg }} kg</span>
              </figcaption>
            </figure>
          }
        </div>
      </div>
    </div>
  `,
  styleUrl: '../../styles/_gym-shared.scss',
  styles: [`
    .gbc-page { display: flex; flex-direction: column; gap: 1.15rem; }
    .gbc-kpi-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.95rem; }
    .gbc-notice {
      display: flex; align-items: center; gap: 0.65rem; padding: 0.75rem 1rem;
      border-radius: 12px; background: #eff6ff; border: 1px solid #bfdbfe;
      color: #1e40af; font-size: 0.8rem; font-weight: 600;
    }
    .gbc-grid { display: grid; grid-template-columns: 1fr 1.25fr; gap: 1.1rem; }
    .gbc-bars { display: flex; flex-direction: column; gap: 1rem; }
    .gbc-bar-label { display: flex; justify-content: space-between; font-size: 0.82rem; margin-bottom: 0.35rem; color: #334155; }
    .gbc-measure-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.65rem; }
    .gbc-measure-tile {
      padding: 0.75rem; border-radius: 12px; background: #faf8ff; border: 1px solid #efeafb;
      display: flex; flex-direction: column; gap: 0.15rem;
    }
    .gbc-measure-tile span { font-size: 0.74rem; color: #64748b; font-weight: 700; }
    .gbc-measure-tile strong { font-size: 1rem; color: #1e1b4b; }
    .gbc-measure-tile small { font-size: 0.72rem; font-weight: 700; color: #15803d; }

    .gbc-gallery { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.9rem; }
    .gbc-photo { margin: 0; display: flex; flex-direction: column; gap: 0.4rem; }
    .gbc-photo img { width: 100%; height: 210px; object-fit: cover; border-radius: 14px; border: 1px solid #e7e2f8; }
    .gbc-photo figcaption { display: flex; flex-direction: column; font-size: 0.78rem; }
    .gbc-photo strong { color: #1e1b4b; }
    .gbc-photo span { color: #64748b; }

    @media (max-width: 1180px) {
      .gbc-kpi-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .gbc-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 720px) {
      .gbc-kpi-grid, .gbc-measure-grid, .gbc-gallery { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
  `],
})
export class GymBodyCompositionComponent {
  private readonly progressService = inject(GymProgressService);

  readonly latest = this.progressService.latestMeasurement;
  readonly photos = this.progressService.progressPhotos;

  readonly fatMass = computed(() => +((this.latest().weightKg * this.latest().bodyFatPct) / 100).toFixed(1));
  readonly leanBodyMass = computed(() => +(this.latest().weightKg - this.fatMass()).toFixed(1));
  readonly leanPct = computed(() => Math.round(100 - this.latest().bodyFatPct));

  readonly allEightMetrics = computed(() => {
    const curr = this.latest();
    const base = this.progressService.measurements()[0] ?? curr;
    return [
      { label: 'Chest', current: curr.chestCm, delta: +(curr.chestCm - base.chestCm).toFixed(1) },
      { label: 'Waist', current: curr.waistCm, delta: +(curr.waistCm - base.waistCm).toFixed(1) },
      { label: 'Hip', current: curr.hipCm, delta: +(curr.hipCm - base.hipCm).toFixed(1) },
      { label: 'Biceps', current: curr.bicepsCm, delta: +(curr.bicepsCm - base.bicepsCm).toFixed(1) },
      { label: 'Thigh', current: curr.thighCm, delta: +(curr.thighCm - base.thighCm).toFixed(1) },
      { label: 'Forearm', current: curr.forearmCm, delta: +(curr.forearmCm - base.forearmCm).toFixed(1) },
      { label: 'Neck', current: curr.neckCm, delta: +(curr.neckCm - base.neckCm).toFixed(1) },
      { label: 'Calf', current: curr.calfCm, delta: +(curr.calfCm - base.calfCm).toFixed(1) },
    ];
  });
}
