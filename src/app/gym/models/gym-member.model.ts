export type WeightUnit = 'kg' | 'lbs';
export type LengthUnit = 'cm' | 'inches';

export interface GymMemberProfile {
  uid: string;
  memberId: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  membershipStatus: 'Active Member' | 'Expiring Soon' | 'Paused' | 'Expired';
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other' | 'Prefer not to say';
  heightCm: number;
  emergencyContact: string;
  fitnessGoalSummary: string;
  preferences: {
    weightUnit: WeightUnit;
    lengthUnit: LengthUnit;
    workoutReminders: boolean;
    nutritionReminders: boolean;
    bookingAlerts: boolean;
    emailReports: boolean;
    profilePrivate: boolean;
    shareProgressWithTrainer: boolean;
  };
}

export interface HealthLifestyleSnapshot {
  sleepHours: number;
  sleepMinutes: number;
  sleepQuality: 'Good' | 'Fair' | 'Optimal';
  dailySteps: number;
  stepsGoal: number;
  restingHeartRate: number;
  heartRateStatus: 'Normal' | 'Athletic' | 'Elevated';
  waterLiters: number;
  waterTargetLiters: number;
}
