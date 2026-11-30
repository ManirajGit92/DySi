import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import * as XLSX from 'xlsx';

import { GymDataTableComponent } from '../../components/gym-data-table/gym-data-table';
import { GymModalComponent } from '../../components/gym-modal/gym-modal';
import {
  GymChartSeries,
  GymProgressChartComponent,
} from '../../components/gym-progress-chart/gym-progress-chart';
import { GymDataService } from '../../services/gym-data.service';
import { GymProgressService } from '../../services/gym-progress.service';

@Component({
  selector: 'app-gym-progress-metrics',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    GymProgressChartComponent,
    GymDataTableComponent,
    GymModalComponent,
  ],
  template: `
    <div class="gpm-page">
      <!-- Top Controls -->
      <div class="g-card gpm-bar">
        <div class="gpm-dates">
          <div class="g-field">
            <label>From</label>
            <input type="date" [(ngModel)]="fromDate" />
          </div>
          <div class="g-field">
            <label>To</label>
            <input type="date" [(ngModel)]="toDate" />
          </div>
        </div>

        <div class="gpm-actions">
          <button type="button" class="g-btn-outline" (click)="exportProgressExcel()">
            <i class="fa-solid fa-file-excel"></i> Download Report
          </button>
          <button type="button" class="g-btn-primary" (click)="showAddModal.set(true)">
            <i class="fa-solid fa-plus"></i> Add Measurement
          </button>
        </div>
      </div>

      <!-- Charts Row -->
      <div class="gpm-charts">
        <div class="g-card">
          <div class="g-card-head">
            <h3><i class="fa-solid fa-weight-scale"></i> Weight &amp; Muscle Mass Progression</h3>
          </div>
          <app-gym-progress-chart [labels]="chartLabels()" [series]="weightMuscleSeries()" />
        </div>

        <div class="g-card">
          <div class="g-card-head">
            <h3><i class="fa-solid fa-fire-flame-curved"></i> Body Fat (%) &amp; BMI History</h3>
          </div>
          <app-gym-progress-chart [labels]="chartLabels()" [series]="fatBmiSeries()" />
        </div>
      </div>

      <!-- Before / After Comparison -->
      @if (photos().length >= 2) {
        <div class="g-card">
          <div class="g-card-head">
            <h3><i class="fa-regular fa-images"></i> Before &amp; After Comparison</h3>
            <span class="g-pill is-green">{{ photos()[0].weightKg }} kg → {{ photos()[photos().length - 1].weightKg }} kg</span>
          </div>
          <div class="gpm-compare">
            <div class="gpm-photo-card">
              <span class="g-pill">Before · {{ photos()[0].date | date: 'mediumDate' }}</span>
              <img [src]="photos()[0].imageUrl" [alt]="photos()[0].label" />
              <strong>{{ photos()[0].weightKg }} kg — {{ photos()[0].label }}</strong>
            </div>
            <div class="gpm-arrow"><i class="fa-solid fa-arrow-right"></i></div>
            <div class="gpm-photo-card">
              <span class="g-pill is-green">Latest · {{ photos()[photos().length - 1].date | date: 'mediumDate' }}</span>
              <img [src]="photos()[photos().length - 1].imageUrl" [alt]="photos()[photos().length - 1].label" />
              <strong>{{ photos()[photos().length - 1].weightKg }} kg — {{ photos()[photos().length - 1].label }}</strong>
            </div>
          </div>
        </div>
      }

      <!-- Measurement History Table -->
      <app-gym-data-table title="Measurement History">
        <table class="g-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Weight (kg)</th>
              <th>Body Fat (%)</th>
              <th>Muscle (kg)</th>
              <th>BMI</th>
              <th>Chest</th>
              <th>Waist</th>
              <th>Hip</th>
              <th>Biceps</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            @for (m of filteredMeasurements(); track m.id) {
              <tr>
                <td><strong>{{ m.date | date: 'mediumDate' }}</strong></td>
                <td>{{ m.weightKg }} kg</td>
                <td>{{ m.bodyFatPct }}%</td>
                <td>{{ m.muscleMassKg }} kg</td>
                <td><span class="g-pill">{{ m.bmi }}</span></td>
                <td>{{ m.chestCm }} cm</td>
                <td>{{ m.waistCm }} cm</td>
                <td>{{ m.hipCm }} cm</td>
                <td>{{ m.bicepsCm }} cm</td>
                <td>{{ m.notes || '—' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </app-gym-data-table>

      <!-- Add Measurement Modal -->
      <app-gym-modal
        [open]="showAddModal()"
        title="Add New Measurement"
        subtitle="Log weight, body composition, and tape measurements"
        icon="fa-solid fa-ruler-combined"
        maxWidth="620px"
        (close)="showAddModal.set(false)"
      >
        <form [formGroup]="form" (ngSubmit)="saveMeasurement()">
          <div class="g-form-grid">
            <div class="g-field">
              <label>Date</label>
              <input type="date" formControlName="date" />
            </div>
            <div class="g-field">
              <label>Weight (kg)</label>
              <input type="number" step="0.1" formControlName="weightKg" />
            </div>
            <div class="g-field">
              <label>Body Fat (%)</label>
              <input type="number" step="0.1" formControlName="bodyFatPct" />
            </div>
            <div class="g-field">
              <label>Muscle Mass (kg)</label>
              <input type="number" step="0.1" formControlName="muscleMassKg" />
            </div>
            <div class="g-field">
              <label>Chest (cm)</label>
              <input type="number" step="0.1" formControlName="chestCm" />
            </div>
            <div class="g-field">
              <label>Waist (cm)</label>
              <input type="number" step="0.1" formControlName="waistCm" />
            </div>
            <div class="g-field">
              <label>Hip (cm)</label>
              <input type="number" step="0.1" formControlName="hipCm" />
            </div>
            <div class="g-field">
              <label>Biceps (cm)</label>
              <input type="number" step="0.1" formControlName="bicepsCm" />
            </div>
            <div class="g-field">
              <label>Thigh (cm)</label>
              <input type="number" step="0.1" formControlName="thighCm" />
            </div>
            <div class="g-field">
              <label>Calf (cm)</label>
              <input type="number" step="0.1" formControlName="calfCm" />
            </div>
            <div class="g-field g-full">
              <label>Notes</label>
              <textarea rows="2" formControlName="notes" placeholder="Optional notes..."></textarea>
            </div>
          </div>
          <div class="g-modal-actions">
            <button type="button" class="g-btn-outline" (click)="showAddModal.set(false)">Cancel</button>
            <button type="submit" class="g-btn-primary">Save Entry</button>
          </div>
        </form>
      </app-gym-modal>
    </div>
  `,
  styleUrl: '../../styles/_gym-shared.scss',
  styles: [`
    .gpm-page { display: flex; flex-direction: column; gap: 1.15rem; }
    .gpm-bar { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; flex-wrap: wrap; }
    .gpm-dates { display: flex; gap: 0.75rem; flex-wrap: wrap; }
    .gpm-actions { display: flex; gap: 0.6rem; flex-wrap: wrap; }
    .gpm-charts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem; }
    .gpm-compare { display: grid; grid-template-columns: 1fr auto 1fr; gap: 1rem; align-items: center; }
    .gpm-photo-card { display: flex; flex-direction: column; align-items: center; gap: 0.55rem; text-align: center; }
    .gpm-photo-card img { width: 100%; max-width: 260px; height: 220px; object-fit: cover; border-radius: 16px; border: 1px solid #e7e2f8; }
    .gpm-arrow { width: 42px; height: 42px; border-radius: 50%; background: #ede9fe; color: #7c3aed; display: grid; place-items: center; font-size: 1.1rem; }

    @media (max-width: 900px) {
      .gpm-charts { grid-template-columns: 1fr; }
      .gpm-compare { grid-template-columns: 1fr; }
      .gpm-arrow { margin: 0 auto; transform: rotate(90deg); }
    }
  `],
})
export class GymProgressMetricsComponent {
  private readonly progressService = inject(GymProgressService);
  private readonly gymData = inject(GymDataService);
  private readonly fb = inject(FormBuilder);

  fromDate = '';
  toDate = '';
  readonly showAddModal = signal(false);
  readonly photos = this.progressService.progressPhotos;

  readonly filteredMeasurements = computed(() =>
    this.progressService.measurements().filter((m) => {
      const okFrom = !this.fromDate || m.date >= this.fromDate;
      const okTo = !this.toDate || m.date <= this.toDate;
      return okFrom && okTo;
    }),
  );

  readonly chartLabels = computed(() =>
    this.filteredMeasurements().map((m) => new Date(m.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
  );

  readonly weightMuscleSeries = computed<GymChartSeries[]>(() => {
    const list = this.filteredMeasurements();
    return [
      { label: 'Weight (kg)', color: '#7c3aed', unit: 'kg', values: list.map((m) => m.weightKg), showCallouts: true },
      { label: 'Muscle Mass (kg)', color: '#10b981', unit: 'kg', values: list.map((m) => m.muscleMassKg) },
    ];
  });

  readonly fatBmiSeries = computed<GymChartSeries[]>(() => {
    const list = this.filteredMeasurements();
    return [
      { label: 'Body Fat (%)', color: '#f97316', unit: '%', values: list.map((m) => m.bodyFatPct), showCallouts: true },
      { label: 'BMI', color: '#3b82f6', unit: '', values: list.map((m) => m.bmi) },
    ];
  });

  readonly form = this.fb.group({
    date: [new Date().toISOString().split('T')[0], Validators.required],
    weightKg: [65.0, [Validators.required, Validators.min(20)]],
    bodyFatPct: [16.5, [Validators.required, Validators.min(3)]],
    muscleMassKg: [52.5, [Validators.required, Validators.min(10)]],
    chestCm: [92, Validators.required],
    waistCm: [70, Validators.required],
    hipCm: [82, Validators.required],
    bicepsCm: [32, Validators.required],
    thighCm: [54, Validators.required],
    calfCm: [36, Validators.required],
    notes: [''],
  });

  async saveMeasurement(): Promise<void> {
    if (this.form.invalid) return;
    const v = this.form.value;
    const hMeters = (this.gymData.profile().heightCm || 165) / 100;
    const wt = Number(v.weightKg) || 65;
    const bmi = +(wt / (hMeters * hMeters)).toFixed(1);
    const prev = this.progressService.latestMeasurement();

    await this.progressService.addMeasurement({
      date: v.date || new Date().toISOString().split('T')[0],
      weightKg: wt,
      bodyFatPct: Number(v.bodyFatPct) || prev.bodyFatPct,
      muscleMassKg: Number(v.muscleMassKg) || prev.muscleMassKg,
      bmi,
      chestCm: Number(v.chestCm) || prev.chestCm,
      waistCm: Number(v.waistCm) || prev.waistCm,
      hipCm: Number(v.hipCm) || prev.hipCm,
      bicepsCm: Number(v.bicepsCm) || prev.bicepsCm,
      thighCm: Number(v.thighCm) || prev.thighCm,
      forearmCm: prev.forearmCm,
      neckCm: prev.neckCm,
      calfCm: Number(v.calfCm) || prev.calfCm,
      verifiedMedicalData: false,
      notes: v.notes || '',
    });
    this.showAddModal.set(false);
  }

  exportProgressExcel(): void {
    const ws = XLSX.utils.json_to_sheet(this.filteredMeasurements());
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'ProgressMetrics');
    XLSX.writeFile(wb, 'Dysi-Gym-Progress-Report.xlsx');
  }
}
