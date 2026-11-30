export interface GymMembershipPlan {
  id: string;
  planName: string;
  tier: 'Basic' | 'Pro' | 'Elite Transformation';
  startDate: string;
  expiryDate: string;
  status: 'Active' | 'Expiring Soon' | 'Expired';
  monthlyWorkoutTarget: number;
  completedThisMonth: number;
  trainer: {
    name: string;
    specialty: string;
    email: string;
    phone: string;
    avatarUrl: string;
  };
  nutritionPlanName: string;
  nutritionSummary: string;
  benefits: string[];
  renewalAmount: number;
  autoRenew: boolean;
}
