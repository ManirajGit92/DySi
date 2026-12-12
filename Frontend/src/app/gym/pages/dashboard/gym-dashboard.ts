import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { GymModalComponent } from '../../components/gym-modal/gym-modal';
import {
  GymChartSeries,
  GymProgressChartComponent,
} from '../../components/gym-progress-chart/gym-progress-chart';
import { GymStatCardComponent } from '../../components/gym-stat-card/gym-stat-card';
import { MealCategory } from '../../models/nutrition.model';
import { WorkoutCategory } from '../../models/workout.model';
import { GymDataService } from '../../services/gym-data.service';
import { GymNutritionService } from '../../services/gym-nutrition.service';
import { GymProgressService } from '../../services/gym-progress.service';
import { GymWorkoutService } from '../../services/gym-workout.service';

@Component({
  selector: 'app-gym-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    GymStatCardComponent,
    GymProgressChartComponent,
    GymModalComponent,
  ],
  templateUrl: './gym-dashboard.html',
  styleUrl: './gym-dashboard.scss',
})
export class GymDashboardComponent {
  readonly gymData = inject(GymDataService);
  readonly workoutService = inject(GymWorkoutService);
  readonly nutritionService = inject(GymNutritionService);
  readonly progressService = inject(GymProgressService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly rangeOptions = ['7 Days', '30 Days', '3 Months', '6 Months', '1 Year', 'Custom'];
  readonly selectedRange = signal<string>('3 Months');
  readonly activeModal = signal<'workout' | 'food' | 'measurement' | 'photo' | null>(null);
  readonly isUploadingPhoto = signal(false);

  readonly latest = this.progressService.latestMeasurement;
  readonly previous = this.progressService.previousMeasurement;
  readonly todayWorkout = this.workoutService.todayWorkout;
  readonly nutritionTotals = this.nutritionService.dailyTotals;
  readonly nutritionTargets = this.nutritionService.targets;
  readonly weeklySummary = this.workoutService.weeklySummary;
  readonly lifestyle = this.gymData.lifestyle;

  readonly topGoals = computed(() => this.progressService.goals().slice(0, 3));
  readonly recentPhotos = computed(() => this.progressService.progressPhotos().slice(-3));

  readonly weightDelta = computed(() => {
    const first = this.progressService.measurements()[0];
    const curr = this.latest();
    if (!first || !curr) return '0 kg';
    const diff = +(curr.weightKg - first.weightKg).toFixed(1);
    return `${diff > 0 ? '+' : ''}${diff} kg (4 weeks)`;
  });

  readonly bodyFatDelta = computed(() => {
    const first = this.progressService.measurements()[0];
    const curr = this.latest();
    if (!first || !curr) return '0 %';
    const diff = +(curr.bodyFatPct - first.bodyFatPct).toFixed(1);
    return `${diff > 0 ? '+' : ''}${diff} %`;
  });

  readonly muscleDelta = computed(() => {
    const first = this.progressService.measurements()[0];
    const curr = this.latest();
    if (!first || !curr) return '0 kg';
    const diff = +(curr.muscleMassKg - first.muscleMassKg).toFixed(1);
    return `${diff > 0 ? '+' : ''}${diff} kg`;
  });

  readonly bmiStatus = computed(() => {
    const bmi = this.latest()?.bmi ?? 22;
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
  });

  readonly bodyMetricsList = computed(() => {
    const curr = this.latest();
    const first = this.progressService.measurements()[0] ?? curr;
    const fmt = (a: number, b: number) => {
      const d = +(a - b).toFixed(1);
      return `${d > 0 ? '+' : ''}${d} cm`;
    };
    return [
      { label: 'Chest', value: `${curr.chestCm} cm`, delta: fmt(curr.chestCm, first.chestCm), up: curr.chestCm > first.chestCm },
      { label: 'Waist', value: `${curr.waistCm} cm`, delta: fmt(curr.waistCm, first.waistCm), up: curr.waistCm > first.waistCm },
      { label: 'Hip', value: `${curr.hipCm} cm`, delta: fmt(curr.hipCm, first.hipCm), up: curr.hipCm > first.hipCm },
      { label: 'Biceps', value: `${curr.bicepsCm} cm`, delta: fmt(curr.bicepsCm, first.bicepsCm), up: curr.bicepsCm >= first.bicepsCm },
      { label: 'Thigh', value: `${curr.thighCm} cm`, delta: fmt(curr.thighCm, first.thighCm), up: curr.thighCm >= first.thighCm },
    ];
  });

  readonly chartLabels = computed(() =>
    this.progressService.measurements().map((m) => {
      const d = new Date(m.date);
      return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    }),
  );

  readonly chartSeries = computed<GymChartSeries[]>(() => {
    const list = this.progressService.measurements();
    return [
      { label: 'Weight (kg)', color: '#7c3aed', unit: 'kg', values: list.map((m) => m.weightKg), showCallouts: true },
      { label: 'Body Fat (%)', color: '#3b82f6', unit: '%', values: list.map((m) => m.bodyFatPct + 38) },
      { label: 'Muscle Mass (kg)', color: '#10b981', unit: 'kg', values: list.map((m) => m.muscleMassKg) },
    ];
  });

  // Quick-Action Reactive Forms
  readonly quickWorkoutForm = this.fb.group({
    title: ['Upper Body Strength', Validators.required],
    category: ['Strength Training' as WorkoutCategory, Validators.required],
    durationMinutes: [45, [Validators.required, Validators.min(5)]],
    notes: [''],
  });

  readonly quickFoodForm = this.fb.group({
    meal: ['Lunch' as MealCategory, Validators.required],
    name: ['', Validators.required],
    servingSize: ['1 serving', Validators.required],
    calories: [350, [Validators.required, Validators.min(1)]],
    protein: [28, [Validators.required, Validators.min(0)]],
    carbs: [35, [Validators.required, Validators.min(0)]],
    fat: [10, [Validators.required, Validators.min(0)]],
  });

  readonly quickMeasurementForm = this.fb.group({
    date: [new Date().toISOString().split('T')[0], Validators.required],
    weightKg: [65.0, [Validators.required, Validators.min(20)]],
    bodyFatPct: [16.5, [Validators.required, Validators.min(3)]],
    muscleMassKg: [52.5, [Validators.required, Validators.min(10)]],
    waistCm: [70, [Validators.required, Validators.min(40)]],
    chestCm: [92, [Validators.required, Validators.min(50)]],
    notes: [''],
  });

  readonly quickPhotoForm = this.fb.group({
    date: [new Date().toISOString().split('T')[0], Validators.required],
    weightKg: [65.0, [Validators.required, Validators.min(20)]],
    label: ['Monthly Check-in', Validators.required],
    imageUrl: ['https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=400&q=80', Validators.required],
  });

  startTodayWorkout(): void {
    const wk = this.todayWorkout();
    if (wk) {
      void this.router.navigate(['/official/gym/workouts', wk.id]);
    }
  }

  async submitQuickWorkout(): Promise<void> {
    if (this.quickWorkoutForm.invalid) return;
    const v = this.quickWorkoutForm.value;
    await this.workoutService.quickLogWorkout(
      v.title || 'Custom Workout',
      (v.category as WorkoutCategory) || 'Strength Training',
      Number(v.durationMinutes) || 45,
      v.notes || '',
    );
    this.activeModal.set(null);
  }

  async submitQuickFood(): Promise<void> {
    if (this.quickFoodForm.invalid) return;
    const v = this.quickFoodForm.value;
    await this.nutritionService.addFoodEntry({
      date: this.gymData.selectedDate(),
      meal: (v.meal as MealCategory) || 'Lunch',
      name: v.name || 'Meal',
      quantity: 1,
      servingSize: v.servingSize || '1 serving',
      calories: Number(v.calories) || 0,
      protein: Number(v.protein) || 0,
      carbs: Number(v.carbs) || 0,
      fat: Number(v.fat) || 0,
      fiber: 5,
    });
    this.quickFoodForm.patchValue({ name: '' });
    this.activeModal.set(null);
  }

  async submitQuickMeasurement(): Promise<void> {
    if (this.quickMeasurementForm.invalid) return;
    const v = this.quickMeasurementForm.value;
    const prev = this.latest();
    const hMeters = (this.gymData.profile().heightCm || 165) / 100;
    const wt = Number(v.weightKg) || prev.weightKg;
    const bmi = +(wt / (hMeters * hMeters)).toFixed(1);
    await this.progressService.addMeasurement({
      ...prev,
      date: v.date || new Date().toISOString().split('T')[0],
      weightKg: wt,
      bodyFatPct: Number(v.bodyFatPct) || prev.bodyFatPct,
      muscleMassKg: Number(v.muscleMassKg) || prev.muscleMassKg,
      bmi,
      waistCm: Number(v.waistCm) || prev.waistCm,
      chestCm: Number(v.chestCm) || prev.chestCm,
      notes: v.notes || '',
    });
    this.activeModal.set(null);
  }

  async onPhotoFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.isUploadingPhoto.set(true);
    try {
      const url = await this.gymData.uploadProgressImage(file);
      this.quickPhotoForm.patchValue({ imageUrl: url });
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          this.quickPhotoForm.patchValue({ imageUrl: reader.result });
        }
      };
      reader.readAsDataURL(file);
    } finally {
      this.isUploadingPhoto.set(false);
    }
  }

  async submitQuickPhoto(): Promise<void> {
    if (this.quickPhotoForm.invalid) return;
    const v = this.quickPhotoForm.value;
    await this.progressService.addProgressPhoto({
      date: v.date || new Date().toISOString().split('T')[0],
      weightKg: Number(v.weightKg) || this.latest().weightKg,
      label: v.label || 'Progress Photo',
      imageUrl: v.imageUrl || '',
    });
    this.activeModal.set(null);
  }
}
