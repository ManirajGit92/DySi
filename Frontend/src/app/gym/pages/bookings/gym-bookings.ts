import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { GymDataTableComponent } from '../../components/gym-data-table/gym-data-table';
import { GymModalComponent } from '../../components/gym-modal/gym-modal';
import { GymSessionBooking, SessionBookingType } from '../../models/attendance.model';
import { GymBookingService } from '../../services/gym-booking.service';

@Component({
  selector: 'app-gym-bookings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, GymDataTableComponent, GymModalComponent],
  template: `
    <div class="gbk-page">
      <div class="g-card gbk-top">
        <div class="gbk-types">
          <button type="button" class="gbk-pill" [class.is-active]="typeFilter() === 'All'" (click)="typeFilter.set('All')">All</button>
          @for (t of bookingService.sessionTypes; track t) {
            <button type="button" class="gbk-pill" [class.is-active]="typeFilter() === t" (click)="typeFilter.set(t)">{{ t }}</button>
          }
        </div>
        <button type="button" class="g-btn-primary" (click)="showBookModal.set(true)">
          <i class="fa-solid fa-plus"></i> Book Session
        </button>
      </div>

      <app-gym-data-table title="Scheduled Sessions & Appointments">
        <table class="g-table">
          <thead>
            <tr>
              <th>Session</th>
              <th>Type</th>
              <th>Date &amp; Time</th>
              <th>Trainer</th>
              <th>Location</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (b of filteredBookings(); track b.id) {
              <tr>
                <td><strong>{{ b.title }}</strong></td>
                <td><span class="g-pill">{{ b.type }}</span></td>
                <td>{{ b.date | date: 'mediumDate' }}<br /><small class="gbk-sub">{{ b.timeSlot }}</small></td>
                <td>{{ b.trainerName }}</td>
                <td>{{ b.location }}</td>
                <td>
                  <span
                    class="g-pill"
                    [class.is-green]="b.status === 'Confirmed' || b.status === 'Completed'"
                    [class.is-amber]="b.status === 'Pending'"
                    [class.is-red]="b.status === 'Cancelled'"
                  >
                    {{ b.status }}
                  </span>
                </td>
                <td>
                  <div class="gbk-acts">
                    @if (b.status === 'Confirmed' || b.status === 'Pending') {
                      <button type="button" class="g-btn-outline gbk-sm" (click)="openReschedule(b)">Reschedule</button>
                      <button type="button" class="g-btn-danger gbk-sm" (click)="cancelBooking(b)">Cancel</button>
                    } @else {
                      <span class="gbk-sub">{{ b.cancellationReason || '—' }}</span>
                    }
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </app-gym-data-table>

      <!-- Book New Session Modal -->
      <app-gym-modal
        [open]="showBookModal()"
        title="Book Gym Session"
        subtitle="Schedule personal training, classes, or assessments"
        icon="fa-regular fa-calendar-plus"
        (close)="showBookModal.set(false)"
      >
        <form [formGroup]="bookForm" (ngSubmit)="submitBooking()">
          <div class="g-form-grid">
            <div class="g-field">
              <label>Session Type</label>
              <select formControlName="type">
                @for (t of bookingService.sessionTypes; track t) {
                  <option [value]="t">{{ t }}</option>
                }
              </select>
            </div>
            <div class="g-field">
              <label>Trainer</label>
              <select formControlName="trainerName">
                <option value="Coach Vikram Nair">Coach Vikram Nair</option>
                <option value="Ananya Rao">Ananya Rao</option>
                <option value="Rohan Verma">Rohan Verma</option>
              </select>
            </div>
            <div class="g-field g-full">
              <label>Session Title</label>
              <input type="text" formControlName="title" placeholder="e.g. Strength Form Check" />
            </div>
            <div class="g-field">
              <label>Date</label>
              <input type="date" formControlName="date" />
            </div>
            <div class="g-field">
              <label>Time Slot</label>
              <select formControlName="timeSlot">
                <option value="06:30 AM – 07:30 AM">06:30 AM – 07:30 AM</option>
                <option value="08:00 AM – 09:00 AM">08:00 AM – 09:00 AM</option>
                <option value="05:30 PM – 06:30 PM">05:30 PM – 06:30 PM</option>
                <option value="07:00 PM – 08:00 PM">07:00 PM – 08:00 PM</option>
              </select>
            </div>
            <div class="g-field g-full">
              <label>Location</label>
              <input type="text" formControlName="location" placeholder="Strength Zone A / Zen Studio" />
            </div>
          </div>
          <div class="g-modal-actions">
            <button type="button" class="g-btn-outline" (click)="showBookModal.set(false)">Cancel</button>
            <button type="submit" class="g-btn-primary">Confirm Booking</button>
          </div>
        </form>
      </app-gym-modal>

      <!-- Reschedule Modal -->
      <app-gym-modal
        [open]="!!rescheduleTarget()"
        title="Reschedule Session"
        [subtitle]="rescheduleTarget()?.title || ''"
        icon="fa-regular fa-clock"
        (close)="rescheduleTarget.set(null)"
      >
        <form [formGroup]="rescheduleForm" (ngSubmit)="submitReschedule()">
          <div class="g-form-grid">
            <div class="g-field">
              <label>New Date</label>
              <input type="date" formControlName="date" />
            </div>
            <div class="g-field">
              <label>New Time Slot</label>
              <select formControlName="timeSlot">
                <option value="06:30 AM – 07:30 AM">06:30 AM – 07:30 AM</option>
                <option value="08:00 AM – 09:00 AM">08:00 AM – 09:00 AM</option>
                <option value="05:30 PM – 06:30 PM">05:30 PM – 06:30 PM</option>
                <option value="07:00 PM – 08:00 PM">07:00 PM – 08:00 PM</option>
              </select>
            </div>
          </div>
          <div class="g-modal-actions">
            <button type="button" class="g-btn-outline" (click)="rescheduleTarget.set(null)">Cancel</button>
            <button type="submit" class="g-btn-primary">Update Schedule</button>
          </div>
        </form>
      </app-gym-modal>
    </div>
  `,
  styleUrl: '../../styles/_gym-shared.scss',
  styles: [`
    .gbk-page { display: flex; flex-direction: column; gap: 1.15rem; }
    .gbk-top { display: flex; justify-content: space-between; align-items: center; gap: 0.9rem; flex-wrap: wrap; }
    .gbk-types { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .gbk-pill {
      padding: 0.4rem 0.8rem; border-radius: 999px; border: 1px solid #e4ddf9;
      background: #faf8ff; color: #475569; font-size: 0.76rem; font-weight: 700; cursor: pointer;
    }
    .gbk-pill.is-active { background: linear-gradient(135deg, #7c3aed, #6366f1); color: #fff; border-color: transparent; }
    .gbk-sub { color: #64748b; font-size: 0.74rem; }
    .gbk-acts { display: flex; gap: 0.4rem; }
    .gbk-sm { padding: 0.34rem 0.65rem; font-size: 0.75rem; }
  `],
})
export class GymBookingsComponent {
  readonly bookingService = inject(GymBookingService);
  private readonly fb = inject(FormBuilder);

  readonly typeFilter = signal('All');
  readonly showBookModal = signal(false);
  readonly rescheduleTarget = signal<GymSessionBooking | null>(null);

  readonly filteredBookings = computed(() =>
    this.bookingService.bookings().filter((b) => this.typeFilter() === 'All' || b.type === this.typeFilter()),
  );

  readonly bookForm = this.fb.group({
    type: ['Personal Training' as SessionBookingType, Validators.required],
    title: ['', Validators.required],
    trainerName: ['Coach Vikram Nair', Validators.required],
    date: [new Date().toISOString().split('T')[0], Validators.required],
    timeSlot: ['06:30 AM – 07:30 AM', Validators.required],
    location: ['Strength Zone A', Validators.required],
  });

  readonly rescheduleForm = this.fb.group({
    date: ['', Validators.required],
    timeSlot: ['', Validators.required],
  });

  async submitBooking(): Promise<void> {
    if (this.bookForm.invalid) return;
    const v = this.bookForm.value;
    await this.bookingService.createBooking({
      type: (v.type as SessionBookingType) || 'Personal Training',
      title: v.title || 'Gym Session',
      trainerName: v.trainerName || 'Coach Vikram Nair',
      date: v.date || new Date().toISOString().split('T')[0],
      timeSlot: v.timeSlot || '06:30 AM – 07:30 AM',
      location: v.location || 'Strength Zone A',
    });
    this.bookForm.patchValue({ title: '' });
    this.showBookModal.set(false);
  }

  openReschedule(b: GymSessionBooking): void {
    this.rescheduleTarget.set(b);
    this.rescheduleForm.patchValue({ date: b.date, timeSlot: b.timeSlot });
  }

  async submitReschedule(): Promise<void> {
    const target = this.rescheduleTarget();
    if (!target || this.rescheduleForm.invalid) return;
    const v = this.rescheduleForm.value;
    await this.bookingService.rescheduleBooking(target.id, v.date || target.date, v.timeSlot || target.timeSlot);
    this.rescheduleTarget.set(null);
  }

  async cancelBooking(b: GymSessionBooking): Promise<void> {
    if (!confirm(`Cancel "${b.title}" on ${b.date}?`)) return;
    await this.bookingService.cancelBooking(b.id);
  }
}
