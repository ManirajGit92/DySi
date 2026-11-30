export type GoalCategory =
  | 'Weight Loss'
  | 'Muscle Gain'
  | 'Body Fat Reduction'
  | 'Strength Improvement'
  | 'Workout Consistency'
  | 'Daily Steps'
  | 'Nutrition';

export type GoalStatus = 'In Progress' | 'Completed' | 'Behind' | 'Paused';

export interface GymGoal {
  id: string;
  name: string;
  category: GoalCategory;
  unit: string;
  startValue: number;
  targetValue: number;
  currentValue: number;
  startDate: string;
  targetDate: string;
  status: GoalStatus;
  direction: 'decrease' | 'increase';
}
