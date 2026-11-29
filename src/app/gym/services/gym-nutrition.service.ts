import { Injectable, computed, inject } from '@angular/core';

import { DailyNutritionTargets, FoodEntry, MealCategory } from '../models/nutrition.model';
import { GymDataService } from './gym-data.service';

@Injectable({ providedIn: 'root' })
export class GymNutritionService {
  private readonly gymData = inject(GymDataService);

  readonly mealCategories: MealCategory[] = ['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner'];
  readonly targets = computed(() => this.gymData.workspace().nutritionTargets);
  readonly allEntries = computed(() => this.gymData.workspace().foodEntries);

  readonly todayEntries = computed(() => {
    const date = this.gymData.selectedDate();
    const entries = this.allEntries().filter((e) => e.date === date);
    return entries.length ? entries : this.allEntries();
  });

  readonly dailyTotals = computed(() => {
    const items = this.todayEntries();
    const t = this.targets();
    const calories = items.reduce((sum, i) => sum + i.calories, 0);
    const protein = items.reduce((sum, i) => sum + i.protein, 0);
    const carbs = items.reduce((sum, i) => sum + i.carbs, 0);
    const fat = items.reduce((sum, i) => sum + i.fat, 0);
    const fiber = items.reduce((sum, i) => sum + i.fiber, 0);
    const waterLiters = this.gymData.lifestyle().waterLiters;

    return {
      calories,
      protein,
      carbs,
      fat,
      fiber,
      waterLiters,
      caloriesPct: Math.min(100, Math.round((calories / Math.max(1, t.calories)) * 100)),
      proteinPct: Math.min(100, Math.round((protein / Math.max(1, t.protein)) * 100)),
      carbsPct: Math.min(100, Math.round((carbs / Math.max(1, t.carbs)) * 100)),
      fatPct: Math.min(100, Math.round((fat / Math.max(1, t.fat)) * 100)),
      waterPct: Math.min(100, Math.round((waterLiters / Math.max(0.1, t.waterLiters)) * 100)),
    };
  });

  async addFoodEntry(entry: Omit<FoodEntry, 'id'>): Promise<void> {
    const item: FoodEntry = { ...entry, id: `food-${Date.now()}` };
    await this.gymData.mutate((curr) => ({
      ...curr,
      foodEntries: [item, ...curr.foodEntries],
    }));
  }

  async updateFoodEntry(updated: FoodEntry): Promise<void> {
    await this.gymData.mutate((curr) => ({
      ...curr,
      foodEntries: curr.foodEntries.map((item) => (item.id === updated.id ? updated : item)),
    }));
  }

  async deleteFoodEntry(id: string): Promise<void> {
    await this.gymData.mutate((curr) => ({
      ...curr,
      foodEntries: curr.foodEntries.filter((item) => item.id !== id),
    }));
  }

  async updateTargets(targets: DailyNutritionTargets): Promise<void> {
    await this.gymData.mutate((curr) => ({
      ...curr,
      nutritionTargets: targets,
    }));
  }

  async addWater(deltaLiters: number): Promise<void> {
    const current = this.gymData.lifestyle().waterLiters;
    const next = Math.max(0, Math.round((current + deltaLiters) * 10) / 10);
    await this.gymData.updateLifestyle({ waterLiters: next });
  }
}
