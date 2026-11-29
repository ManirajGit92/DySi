export type MealCategory = 'Breakfast' | 'Lunch' | 'Evening Snacks' | 'Dinner';

export interface FoodEntry {
  id: string;
  date: string; // YYYY-MM-DD
  meal: MealCategory;
  name: string;
  quantity: number;
  servingSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface DailyNutritionTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  waterLiters: number;
}
