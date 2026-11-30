export type WorkoutCategory =
  | 'Strength Training'
  | 'Cardio'
  | 'Weight Loss'
  | 'Muscle Building'
  | 'Flexibility'
  | 'HIIT'
  | 'Yoga'
  | 'Recovery';

export type WorkoutDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface ExerciseItem {
  id: string;
  name: string;
  muscleGroup: string;
  sets: number;
  reps: string;
  targetWeightKg: number;
  restSeconds: number;
  instructions: string;
  trainerNotes?: string;
  illustrationIcon: string;
  completedSets?: number;
  actualWeightKg?: number;
  actualReps?: string;
}

export interface GymWorkout {
  id: string;
  name: string;
  category: WorkoutCategory;
  difficulty: WorkoutDifficulty;
  durationMinutes: number;
  targetMuscles: string[];
  caloriesBurnEstimate: number;
  imageUrl: string;
  description: string;
  status: 'Scheduled' | 'In Progress' | 'Completed';
  scheduledDay?: string;
  lastCompletedAt?: string;
  exercises: ExerciseItem[];
}

export interface WorkoutLogEntry {
  id: string;
  workoutId: string;
  workoutName: string;
  category: WorkoutCategory;
  date: string;
  durationMinutes: number;
  caloriesBurned: number;
  completedExercises: number;
  totalExercises: number;
  notes?: string;
}

export interface WeeklyScheduleItem {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  title: string;
  workoutId?: string;
  status: 'completed' | 'rest' | 'missed' | 'upcoming';
}
