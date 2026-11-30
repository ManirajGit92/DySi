import { Injectable, computed, inject } from '@angular/core';

import {
  ExerciseItem,
  GymWorkout,
  WeeklyScheduleItem,
  WorkoutCategory,
  WorkoutLogEntry,
} from '../models/workout.model';
import { GymDataService } from './gym-data.service';

@Injectable({ providedIn: 'root' })
export class GymWorkoutService {
  private readonly gymData = inject(GymDataService);

  readonly categories: WorkoutCategory[] = [
    'Strength Training',
    'Cardio',
    'Weight Loss',
    'Muscle Building',
    'Flexibility',
    'HIIT',
    'Yoga',
    'Recovery',
  ];

  readonly workouts = computed(() => this.gymData.workspace().workouts);
  readonly workoutLogs = computed(() => this.gymData.workspace().workoutLogs);
  readonly weeklySchedule = computed(() => this.gymData.workspace().weeklySchedule);

  readonly todayWorkout = computed<GymWorkout>(() => {
    const list = this.workouts();
    return list.find((w) => w.status !== 'Completed') ?? list[0];
  });

  readonly weeklySummary = computed(() => {
    const sched = this.weeklySchedule();
    const planned = sched.filter((s) => s.status !== 'rest').length;
    const completed = sched.filter((s) => s.status === 'completed').length;
    const pct = planned > 0 ? Math.round((completed / planned) * 100) : 0;
    return { planned, completed, pct, items: sched };
  });

  getWorkoutById(id: string): GymWorkout | undefined {
    return this.workouts().find((w) => w.id === id);
  }

  async logWorkoutCompletion(
    workout: GymWorkout,
    durationMinutes: number,
    updatedExercises: ExerciseItem[],
    notes?: string,
  ): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    const log: WorkoutLogEntry = {
      id: `log-${Date.now()}`,
      workoutId: workout.id,
      workoutName: workout.name,
      category: workout.category,
      date: today,
      durationMinutes: Math.max(1, durationMinutes),
      caloriesBurned: workout.caloriesBurnEstimate,
      completedExercises: updatedExercises.filter((e) => (e.completedSets ?? 0) > 0).length || updatedExercises.length,
      totalExercises: updatedExercises.length,
      notes,
    };

    await this.gymData.mutate((curr) => {
      const nextWorkouts = curr.workouts.map((w) =>
        w.id === workout.id
          ? {
              ...w,
              status: 'Completed' as const,
              lastCompletedAt: today,
              exercises: updatedExercises,
            }
          : w,
      );

      const nextSchedule: WeeklyScheduleItem[] = curr.weeklySchedule.map((item) =>
        item.workoutId === workout.id ? { ...item, status: 'completed' } : item,
      );

      const nextStreak = curr.workoutStreakDays + 1;

      return {
        ...curr,
        workouts: nextWorkouts,
        weeklySchedule: nextSchedule,
        workoutLogs: [log, ...curr.workoutLogs],
        workoutStreakDays: nextStreak,
        bestStreakDays: Math.max(curr.bestStreakDays, nextStreak),
        plan: {
          ...curr.plan,
          completedThisMonth: curr.plan.completedThisMonth + 1,
        },
      };
    });
  }

  async quickLogWorkout(title: string, category: WorkoutCategory, durationMinutes: number, notes?: string): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    const log: WorkoutLogEntry = {
      id: `log-${Date.now()}`,
      workoutId: 'custom',
      workoutName: title,
      category,
      date: today,
      durationMinutes,
      caloriesBurned: Math.round(durationMinutes * 7.5),
      completedExercises: 1,
      totalExercises: 1,
      notes,
    };

    await this.gymData.mutate((curr) => ({
      ...curr,
      workoutLogs: [log, ...curr.workoutLogs],
      workoutStreakDays: curr.workoutStreakDays + 1,
      bestStreakDays: Math.max(curr.bestStreakDays, curr.workoutStreakDays + 1),
    }));
  }
}
