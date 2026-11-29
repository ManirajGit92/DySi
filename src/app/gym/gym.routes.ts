import { Routes } from '@angular/router';

import { GymLayoutComponent } from './components/gym-layout/gym-layout';

export const GYM_ROUTES: Routes = [
  {
    path: '',
    component: GymLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/dashboard/gym-dashboard').then((m) => m.GymDashboardComponent),
        data: {
          title: 'Dashboard',
          subtitle: 'Track your workouts, progress, nutrition, and achieve your fitness goals.',
        },
      },
      {
        path: 'my-plan',
        loadComponent: () =>
          import('./pages/my-plan/gym-my-plan').then((m) => m.GymMyPlanComponent),
        data: {
          title: 'My Plan',
          subtitle: 'Membership details, assigned coach, weekly schedule, and plan benefits.',
        },
      },
      {
        path: 'workouts',
        loadComponent: () =>
          import('./pages/workouts/gym-workouts').then((m) => m.GymWorkoutsComponent),
        data: {
          title: 'Workouts',
          subtitle: 'Browse structured training routines across strength, cardio, HIIT, yoga, and recovery.',
        },
      },
      {
        path: 'workouts/:id',
        loadComponent: () =>
          import('./pages/workout-details/gym-workout-details').then(
            (m) => m.GymWorkoutDetailsComponent,
          ),
        data: {
          title: 'Workout Details',
          subtitle: 'Live workout runner with timers, exercise instructions, and set logging.',
        },
      },
      {
        path: 'progress',
        loadComponent: () =>
          import('./pages/progress-metrics/gym-progress-metrics').then(
            (m) => m.GymProgressMetricsComponent,
          ),
        data: {
          title: 'Progress & Metrics',
          subtitle: 'Monitor weight, body fat, muscle mass, BMI trends, and before/after milestones.',
        },
      },
      {
        path: 'nutrition',
        loadComponent: () =>
          import('./pages/nutrition-diet/gym-nutrition-diet').then(
            (m) => m.GymNutritionDietComponent,
          ),
        data: {
          title: 'Nutrition & Diet',
          subtitle: 'Track daily calories, macronutrients, meals, and hydration targets.',
        },
      },
      {
        path: 'body-composition',
        loadComponent: () =>
          import('./pages/body-composition/gym-body-composition').then(
            (m) => m.GymBodyCompositionComponent,
          ),
        data: {
          title: 'Body Composition',
          subtitle: 'Lean mass breakdown, 8-point body measurements, and progress gallery.',
        },
      },
      {
        path: 'goals',
        loadComponent: () =>
          import('./pages/goals/gym-goals').then((m) => m.GymGoalsComponent),
        data: {
          title: 'Goals',
          subtitle: 'Create, update, and celebrate your fitness milestones.',
        },
      },
      {
        path: 'attendance',
        loadComponent: () =>
          import('./pages/attendance/gym-attendance').then((m) => m.GymAttendanceComponent),
        data: {
          title: 'Attendance',
          subtitle: 'Track gym check-ins, monthly visit streaks, and attendance consistency.',
        },
      },
      {
        path: 'bookings',
        loadComponent: () =>
          import('./pages/bookings/gym-bookings').then((m) => m.GymBookingsComponent),
        data: {
          title: 'Bookings',
          subtitle: 'Schedule personal training, group classes, yoga, and fitness assessments.',
        },
      },
      {
        path: 'payments',
        loadComponent: () =>
          import('./pages/payments/gym-payments').then((m) => m.GymPaymentsComponent),
        data: {
          title: 'Payments',
          subtitle: 'View membership invoices, renewals, personal training charges, and receipts.',
        },
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./pages/reports/gym-reports').then((m) => m.GymReportsComponent),
        data: {
          title: 'Reports',
          subtitle: 'Generate and export fitness, attendance, and nutrition reports in Excel or PDF.',
        },
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./pages/settings/gym-settings').then((m) => m.GymSettingsComponent),
        data: {
          title: 'Settings',
          subtitle: 'Manage your profile, measurement units, notifications, and privacy preferences.',
        },
      },
    ],
  },
];
