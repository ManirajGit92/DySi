import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { LengthUnit, WeightUnit } from '../../models/gym-member.model';
import { GymDataService } from '../../services/gym-data.service';

@Component({
  selector: 'app-gym-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="saveSettings()" class="gset-page">
      @if (savedBanner()) {
        <div class="gset-saved">
          <i class="fa-solid fa-circle-check"></i> Settings saved successfully!
        </div>
      }

      <div class="gset-grid">
        <!-- Personal Profile & Contact -->
        <section class="g-card">
          <div class="g-card-head">
            <h3><i class="fa-regular fa-user"></i> Personal Profile &amp; Contact</h3>
          </div>
          <div class="g-form-grid">
            <div class="g-field">
              <label>Full Name</label>
              <input type="text" formControlName="fullName" />
            </div>
            <div class="g-field">
              <label>Email Address</label>
              <input type="email" formControlName="email" />
            </div>
            <div class="g-field">
              <label>Phone Number</label>
              <input type="text" formControlName="phone" />
            </div>
            <div class="g-field">
              <label>Emergency Contact</label>
              <input type="text" formControlName="emergencyContact" />
            </div>
            <div class="g-field">
              <label>Date of Birth</label>
              <input type="date" formControlName="dateOfBirth" />
            </div>
            <div class="g-field">
              <label>Height (cm)</label>
              <input type="number" formControlName="heightCm" />
            </div>
            <div class="g-field g-full">
              <label>Fitness Goal Summary</label>
              <textarea rows="2" formControlName="fitnessGoalSummary"></textarea>
            </div>
          </div>
        </section>

        <!-- Units, Notifications & Privacy -->
        <section class="g-card">
          <div class="g-card-head">
            <h3><i class="fa-solid fa-sliders"></i> Units, Notifications &amp; Privacy</h3>
          </div>

          <div class="g-form-grid" style="margin-bottom: 1rem;">
            <div class="g-field">
              <label>Weight Unit</label>
              <select formControlName="weightUnit">
                <option value="kg">Kilograms (kg)</option>
                <option value="lbs">Pounds (lbs)</option>
              </select>
            </div>
            <div class="g-field">
              <label>Measurement Unit</label>
              <select formControlName="lengthUnit">
                <option value="cm">Centimeters (cm)</option>
                <option value="inches">Inches (in)</option>
              </select>
            </div>
          </div>

          <div class="gset-toggles">
            <label class="gset-toggle">
              <span><strong>Workout Reminders</strong><small>Daily push alerts for scheduled sessions</small></span>
              <input type="checkbox" formControlName="workoutReminders" />
            </label>
            <label class="gset-toggle">
              <span><strong>Nutrition Reminders</strong><small>Reminders to log meals and water intake</small></span>
              <input type="checkbox" formControlName="nutritionReminders" />
            </label>
            <label class="gset-toggle">
              <span><strong>Booking Alerts</strong><small>Notifications for upcoming trainer sessions</small></span>
              <input type="checkbox" formControlName="bookingAlerts" />
            </label>
            <label class="gset-toggle">
              <span><strong>Weekly Email Reports</strong><small>Receive progress summary every Sunday</small></span>
              <input type="checkbox" formControlName="emailReports" />
            </label>
            <label class="gset-toggle">
              <span><strong>Share Progress with Trainer</strong><small>Allow assigned coach to view metrics &amp; photos</small></span>
              <input type="checkbox" formControlName="shareProgressWithTrainer" />
            </label>
            <label class="gset-toggle">
              <span><strong>Private Profile Mode</strong><small>Hide your profile from gym leaderboards</small></span>
              <input type="checkbox" formControlName="profilePrivate" />
            </label>
          </div>
        </section>
      </div>

      <div class="gset-footer">
        <button type="button" class="g-btn-outline" (click)="resetForm()">Reset</button>
        <button type="submit" class="g-btn-primary" [disabled]="form.invalid || isSaving()">
          <i class="fa-regular fa-floppy-disk"></i> {{ isSaving() ? 'Saving...' : 'Save Settings' }}
        </button>
      </div>
    </form>
  `,
  styleUrl: '../../styles/_gym-shared.scss',
  styles: [`
    .gset-page { display: flex; flex-direction: column; gap: 1.15rem; }
    .gset-saved {
      padding: 0.78rem 1rem; border-radius: 12px; background: #dcfce7;
      border: 1px solid #86efac; color: #15803d; font-size: 0.84rem; font-weight: 700;
    }
    .gset-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem; }
    .gset-toggles { display: flex; flex-direction: column; gap: 0.55rem; }
    .gset-toggle {
      display: flex; justify-content: space-between; align-items: center; gap: 1rem;
      padding: 0.65rem 0.85rem; border-radius: 12px; background: #faf8ff; border: 1px solid #efeafb;
      cursor: pointer;
      strong { display: block; font-size: 0.84rem; color: #1e1b4b; }
      small  { font-size: 0.73rem; color: #64748b; }
      input  { width: 18px; height: 18px; accent-color: #7c3aed; flex-shrink: 0; }
    }
    .gset-footer {
      display: flex; justify-content: flex-end; gap: 0.7rem;
      padding: 0.9rem 1.2rem; background: #fff; border: 1px solid #e7e2f8; border-radius: 16px;
    }
    @media (max-width: 900px) { .gset-grid { grid-template-columns: 1fr; } }
  `],
})
export class GymSettingsComponent implements OnInit {
  private readonly gymData = inject(GymDataService);
  private readonly fb = inject(FormBuilder);

  readonly isSaving = signal(false);
  readonly savedBanner = signal(false);

  readonly form = this.fb.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    emergencyContact: [''],
    dateOfBirth: [''],
    heightCm: [165, [Validators.required, Validators.min(100)]],
    fitnessGoalSummary: [''],
    weightUnit: ['kg' as WeightUnit],
    lengthUnit: ['cm' as LengthUnit],
    workoutReminders: [true],
    nutritionReminders: [true],
    bookingAlerts: [true],
    emailReports: [false],
    shareProgressWithTrainer: [true],
    profilePrivate: [false],
  });

  ngOnInit(): void {
    this.resetForm();
  }

  resetForm(): void {
    const p = this.gymData.profile();
    this.form.patchValue({
      fullName: p.fullName,
      email: p.email,
      phone: p.phone,
      emergencyContact: p.emergencyContact,
      dateOfBirth: p.dateOfBirth,
      heightCm: p.heightCm,
      fitnessGoalSummary: p.fitnessGoalSummary,
      ...p.preferences,
    });
  }

  async saveSettings(): Promise<void> {
    if (this.form.invalid) return;
    this.isSaving.set(true);
    try {
      const v = this.form.value;
      await this.gymData.updateProfile({
        fullName: v.fullName || '',
        email: v.email || '',
        phone: v.phone || '',
        emergencyContact: v.emergencyContact || '',
        dateOfBirth: v.dateOfBirth || '',
        heightCm: Number(v.heightCm) || 165,
        fitnessGoalSummary: v.fitnessGoalSummary || '',
        preferences: {
          weightUnit: (v.weightUnit as WeightUnit) || 'kg',
          lengthUnit: (v.lengthUnit as LengthUnit) || 'cm',
          workoutReminders: !!v.workoutReminders,
          nutritionReminders: !!v.nutritionReminders,
          bookingAlerts: !!v.bookingAlerts,
          emailReports: !!v.emailReports,
          shareProgressWithTrainer: !!v.shareProgressWithTrainer,
          profilePrivate: !!v.profilePrivate,
        },
      });
      this.savedBanner.set(true);
      setTimeout(() => this.savedBanner.set(false), 3500);
    } finally {
      this.isSaving.set(false);
    }
  }
}
