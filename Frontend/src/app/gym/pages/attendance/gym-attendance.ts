import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { GymDataTableComponent } from '../../components/gym-data-table/gym-data-table';
import { GymStatCardComponent } from '../../components/gym-stat-card/gym-stat-card';
import { GymBookingService } from '../../services/gym-booking.service';

@Component({
  selector: 'app-gym-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule, GymStatCardComponent, GymDataTableComponent],
  template: `
    <div class="ga-page">
      <!-- KPI Row -->
      <section class="ga-kpis">
        <app-gym-stat-card label="Total Visits" [value]="'' + stats().totalVisits" icon="fa-solid fa-door-open" tone="purple" trendText="All time" />
        <app-gym-stat-card label="Monthly Visits" [value]="'' + stats().monthlyVisits" icon="fa-regular fa-calendar-check" tone="blue" trendText="This month" />
        <app-gym-stat-card label="Attendance Rate" [value]="stats().attendancePct + '%'" icon="fa-solid fa-chart-pie" tone="mint" trendText="Consistent" />
        <app-gym-stat-card label="Current Streak" [value]="stats().currentStreak + ' Days'" icon="fa-solid fa-fire" tone="amber" [trendText]="stats().lastCheckIn ? 'Last: ' + stats().lastCheckIn!.checkInTime : 'No check-in'" />
      </section>

      <!-- Filters & Check-In -->
      <div class="g-card ga-bar">
        <div class="ga-filters">
          <div class="g-field">
            <label>Filter Status</label>
            <select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)">
              <option value="All">All Records</option>
              <option value="Present">Present</option>
              <option value="Rest Day">Rest Day</option>
              <option value="Missed">Missed</option>
            </select>
          </div>
          <div class="g-field">
            <label>From Date</label>
            <input type="date" [(ngModel)]="fromDate" />
          </div>
        </div>
        <button type="button" class="g-btn-primary" (click)="checkIn()">
          <i class="fa-solid fa-right-to-bracket"></i> Check In Today
        </button>
      </div>

      <!-- Visual Calendar Strip -->
      <div class="g-card">
        <div class="g-card-head">
          <h3><i class="fa-regular fa-calendar"></i> Monthly Attendance Overview</h3>
        </div>
        <div class="ga-cal-grid">
          @for (rec of bookingService.attendance(); track rec.id) {
            <div class="ga-cal-cell" [class]="'st-' + rec.status.toLowerCase().replace(' ', '-')">
              <strong>{{ rec.date | date: 'dd' }}</strong>
              <span>{{ rec.date | date: 'EEE' }}</span>
              <small>{{ rec.status }}</small>
            </div>
          }
        </div>
      </div>

      <!-- Attendance Table -->
      <app-gym-data-table title="Check-In & Check-Out Logs">
        <table class="g-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Check-In</th>
              <th>Check-Out</th>
              <th>Duration</th>
              <th>Activity</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            @for (rec of filteredRecords(); track rec.id) {
              <tr>
                <td><strong>{{ rec.date | date: 'mediumDate' }}</strong></td>
                <td>{{ rec.checkInTime }}</td>
                <td>{{ rec.checkOutTime }}</td>
                <td>{{ rec.durationMinutes ? rec.durationMinutes + ' min' : '—' }}</td>
                <td>{{ rec.activity }}</td>
                <td>
                  <span
                    class="g-pill"
                    [class.is-green]="rec.status === 'Present'"
                    [class.is-gray]="rec.status === 'Rest Day'"
                    [class.is-red]="rec.status === 'Missed'"
                  >
                    {{ rec.status }}
                  </span>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </app-gym-data-table>
    </div>
  `,
  styleUrl: '../../styles/_gym-shared.scss',
  styles: [`
    .ga-page { display: flex; flex-direction: column; gap: 1.15rem; }
    .ga-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.95rem; }
    .ga-bar { display: flex; justify-content: space-between; align-items: flex-end; gap: 0.9rem; flex-wrap: wrap; }
    .ga-filters { display: flex; gap: 0.75rem; flex-wrap: wrap; }
    .ga-cal-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 0.6rem; }
    .ga-cal-cell {
      padding: 0.7rem 0.5rem; border-radius: 13px; text-align: center;
      display: flex; flex-direction: column; gap: 0.15rem; border: 1px solid #e7e2f8;
      strong { font-size: 1.1rem; color: #1e1b4b; }
      span   { font-size: 0.72rem; color: #64748b; font-weight: 700; }
      small  { font-size: 0.68rem; font-weight: 800; }
    }
    .st-present  { background: #ecfdf5; border-color: #a7f3d0; small { color: #15803d; } }
    .st-rest-day { background: #f8fafc; border-color: #e2e8f0; small { color: #64748b; } }
    .st-missed   { background: #fef2f2; border-color: #fecaca; small { color: #dc2626; } }

    @media (max-width: 900px) { .ga-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  `],
})
export class GymAttendanceComponent {
  readonly bookingService = inject(GymBookingService);

  readonly stats = this.bookingService.attendanceStats;
  readonly statusFilter = signal('All');
  fromDate = '';

  readonly filteredRecords = computed(() =>
    this.bookingService.attendance().filter((r) => {
      const stOk = this.statusFilter() === 'All' || r.status === this.statusFilter();
      const dtOk = !this.fromDate || r.date >= this.fromDate;
      return stOk && dtOk;
    }),
  );

  async checkIn(): Promise<void> {
    await this.bookingService.checkInToday('Gym Floor Session');
  }
}
