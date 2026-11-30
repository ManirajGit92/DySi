import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import * as XLSX from 'xlsx';

import { GymBookingService } from '../../services/gym-booking.service';
import { GymNutritionService } from '../../services/gym-nutrition.service';
import { GymProgressService } from '../../services/gym-progress.service';
import { GymWorkoutService } from '../../services/gym-workout.service';

interface ReportCardConfig {
  id: string;
  title: string;
  description: string;
  icon: string;
  metricLabel: string;
}

@Component({
  selector: 'app-gym-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="gr-page">
      <div class="g-card gr-toolbar">
        <div class="gr-dates">
          <div class="g-field">
            <label>Start Date</label>
            <input type="date" [(ngModel)]="startDate" />
          </div>
          <div class="g-field">
            <label>End Date</label>
            <input type="date" [(ngModel)]="endDate" />
          </div>
        </div>
        <div class="gr-actions">
          <button type="button" class="g-btn-outline" (click)="printPdf()">
            <i class="fa-regular fa-file-pdf"></i> Export PDF
          </button>
          <button type="button" class="g-btn-primary" (click)="exportAllExcel()">
            <i class="fa-solid fa-file-excel"></i> Export Complete Excel
          </button>
        </div>
      </div>

      @if (exportNotice()) {
        <div class="gr-notice"><i class="fa-solid fa-circle-check"></i> {{ exportNotice() }}</div>
      }

      <div class="gr-grid">
        @for (card of reportCards; track card.id) {
          <article class="g-card gr-card">
            <div class="gr-icon"><i [class]="card.icon"></i></div>
            <h3>{{ card.title }}</h3>
            <p>{{ card.description }}</p>
            <span class="g-pill">{{ getRecordSummary(card.id) }}</span>
            <div class="gr-card-btns">
              <button type="button" class="g-btn-outline" (click)="exportSingleExcel(card.id)">
                <i class="fa-solid fa-file-excel"></i> Excel
              </button>
              <button type="button" class="g-btn-outline" (click)="printPdf()">
                <i class="fa-regular fa-file-pdf"></i> PDF
              </button>
            </div>
          </article>
        }
      </div>
    </div>
  `,
  styleUrl: '../../styles/_gym-shared.scss',
  styles: [`
    .gr-page { display: flex; flex-direction: column; gap: 1.15rem; }
    .gr-toolbar { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; flex-wrap: wrap; }
    .gr-dates { display: flex; gap: 0.75rem; flex-wrap: wrap; }
    .gr-actions { display: flex; gap: 0.6rem; flex-wrap: wrap; }
    .gr-notice {
      padding: 0.75rem 1rem; border-radius: 12px; background: #dcfce7;
      border: 1px solid #86efac; color: #15803d; font-size: 0.83rem; font-weight: 700;
    }
    .gr-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.1rem; }
    .gr-card { display: flex; flex-direction: column; gap: 0.55rem; align-items: flex-start; }
    .gr-icon {
      width: 44px; height: 44px; border-radius: 13px; background: #ede9fe;
      color: #7c3aed; display: grid; place-items: center; font-size: 1.15rem;
    }
    .gr-card h3 { margin: 0.25rem 0 0; font-size: 1rem; color: #1e1b4b; }
    .gr-card p { margin: 0; font-size: 0.8rem; color: #64748b; line-height: 1.45; }
    .gr-card-btns { display: flex; gap: 0.5rem; margin-top: 0.45rem; }

    @media (max-width: 1024px) { .gr-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 640px) { .gr-grid { grid-template-columns: 1fr; } }
  `],
})
export class GymReportsComponent {
  private readonly progressService = inject(GymProgressService);
  private readonly workoutService = inject(GymWorkoutService);
  private readonly nutritionService = inject(GymNutritionService);
  private readonly bookingService = inject(GymBookingService);

  startDate = '';
  endDate = '';
  readonly exportNotice = signal('');

  readonly reportCards: ReportCardConfig[] = [
    { id: 'weight', title: 'Weight Progression', description: 'Historical weight, BMI, and body fat percentage trends.', icon: 'fa-solid fa-weight-scale', metricLabel: 'entries' },
    { id: 'workouts', title: 'Workout Performance', description: 'Completed sessions, duration, calories burned, and exercise logs.', icon: 'fa-solid fa-dumbbell', metricLabel: 'sessions' },
    { id: 'attendance', title: 'Attendance Report', description: 'Check-in / check-out logs, monthly visits, and consistency rate.', icon: 'fa-regular fa-calendar-check', metricLabel: 'records' },
    { id: 'nutrition', title: 'Nutrition & Macros', description: 'Daily calorie intake, protein, carbs, fats, and meal breakdowns.', icon: 'fa-solid fa-utensils', metricLabel: 'meals' },
    { id: 'measurements', title: 'Body Measurements', description: 'Full 8-point tape measurements (chest, waist, hip, arms, legs).', icon: 'fa-solid fa-ruler-combined', metricLabel: 'logs' },
    { id: 'goals', title: 'Goal Completion', description: 'Active and completed fitness targets with progress percentages.', icon: 'fa-solid fa-bullseye', metricLabel: 'goals' },
  ];

  getRecordSummary(id: string): string {
    switch (id) {
      case 'weight':
      case 'measurements':
        return `${this.progressService.measurements().length} logged checkpoints`;
      case 'workouts':
        return `${this.workoutService.workoutLogs().length} completed workouts`;
      case 'attendance':
        return `${this.bookingService.attendance().length} attendance logs`;
      case 'nutrition':
        return `${this.nutritionService.allEntries().length} meal entries`;
      case 'goals':
        return `${this.progressService.goals().length} tracked goals`;
      default:
        return '';
    }
  }

  exportSingleExcel(id: string): void {
    const map: Record<string, { name: string; data: unknown[] }> = {
      weight: { name: 'WeightProgression', data: this.progressService.measurements() },
      measurements: { name: 'BodyMeasurements', data: this.progressService.measurements() },
      workouts: { name: 'WorkoutPerformance', data: this.workoutService.workoutLogs() },
      attendance: { name: 'Attendance', data: this.bookingService.attendance() },
      nutrition: { name: 'Nutrition', data: this.nutritionService.allEntries() },
      goals: { name: 'Goals', data: this.progressService.goals() },
    };
    const item = map[id];
    if (!item) return;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(item.data), item.name);
    XLSX.writeFile(wb, `Dysi-Gym-${item.name}.xlsx`);
    this.exportNotice.set(`Downloaded Dysi-Gym-${item.name}.xlsx`);
  }

  exportAllExcel(): void {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.progressService.measurements()), 'Measurements');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.workoutService.workoutLogs()), 'Workouts');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.nutritionService.allEntries()), 'Nutrition');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.bookingService.attendance()), 'Attendance');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(this.progressService.goals()), 'Goals');
    XLSX.writeFile(wb, 'Dysi-Gym-Complete-Report.xlsx');
    this.exportNotice.set('Downloaded Dysi-Gym-Complete-Report.xlsx');
  }

  printPdf(): void {
    window.print();
  }
}
