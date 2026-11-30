import { Injectable, computed, inject } from '@angular/core';

import { GoalCategory, GymGoal } from '../models/goal.model';
import { BodyMeasurementEntry, ProgressPhoto } from '../models/measurement.model';
import { GymDataService } from './gym-data.service';

@Injectable({ providedIn: 'root' })
export class GymProgressService {
  private readonly gymData = inject(GymDataService);

  readonly goalCategories: GoalCategory[] = [
    'Weight Loss',
    'Muscle Gain',
    'Body Fat Reduction',
    'Strength Improvement',
    'Workout Consistency',
    'Daily Steps',
    'Nutrition',
  ];

  readonly measurements = computed(() =>
    [...this.gymData.workspace().measurements].sort((a, b) => a.date.localeCompare(b.date)),
  );

  readonly latestMeasurement = computed<BodyMeasurementEntry>(() => {
    const list = this.measurements();
    return list[list.length - 1];
  });

  readonly previousMeasurement = computed<BodyMeasurementEntry | null>(() => {
    const list = this.measurements();
    return list.length >= 2 ? list[list.length - 2] : null;
  });

  readonly progressPhotos = computed(() => this.gymData.workspace().progressPhotos);
  readonly goals = computed(() => this.gymData.workspace().goals);

  computeGoalPercent(goal: GymGoal): number {
    if (goal.status === 'Completed') return 100;
    const totalSpan = Math.abs(goal.targetValue - goal.startValue);
    if (totalSpan === 0) return 100;
    const progress =
      goal.direction === 'decrease'
        ? goal.startValue - goal.currentValue
        : goal.currentValue - goal.startValue;
    return Math.max(0, Math.min(100, Math.round((progress / totalSpan) * 100)));
  }

  async addMeasurement(entry: Omit<BodyMeasurementEntry, 'id'>): Promise<void> {
    const item: BodyMeasurementEntry = { ...entry, id: `m-${Date.now()}` };
    await this.gymData.mutate((curr) => ({
      ...curr,
      measurements: [...curr.measurements, item],
    }));
  }

  async addProgressPhoto(photo: Omit<ProgressPhoto, 'id'>): Promise<void> {
    const item: ProgressPhoto = { ...photo, id: `ph-${Date.now()}` };
    await this.gymData.mutate((curr) => ({
      ...curr,
      progressPhotos: [...curr.progressPhotos, item],
    }));
  }

  async addGoal(goal: Omit<GymGoal, 'id'>): Promise<void> {
    const item: GymGoal = { ...goal, id: `goal-${Date.now()}` };
    await this.gymData.mutate((curr) => ({
      ...curr,
      goals: [item, ...curr.goals],
    }));
  }

  async updateGoal(updated: GymGoal): Promise<void> {
    await this.gymData.mutate((curr) => ({
      ...curr,
      goals: curr.goals.map((g) => (g.id === updated.id ? updated : g)),
    }));
  }

  async deleteGoal(id: string): Promise<void> {
    await this.gymData.mutate((curr) => ({
      ...curr,
      goals: curr.goals.filter((g) => g.id !== id),
    }));
  }
}
