import { Routes } from '@angular/router';
import { superAdminGuard } from './core/guards/super-admin.guard';

export const routes: Routes = [
  // 1. Root redirects to official DySi website
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'official',
  },
  // 2. All official DySi website & platform routes under /official/*
  {
    path: 'official',
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./pages/official-site/official-site').then((m) => m.OfficialSiteComponent),
      },
      {
        path: 'services',
        loadComponent: () =>
          import('./pages/services-page/services-page').then((m) => m.ServicesPageComponent),
      },
      {
        path: 'bookTicket',
        loadComponent: () =>
          import('./pages/booking/booking-page').then((m) => m.BookingPageComponent),
      },
      {
        path: 'admin',
        loadComponent: () => import('./pages/admin/admin').then((m) => m.AdminComponent),
      },
      {
        path: 'super-admin',
        loadComponent: () =>
          import('./pages/super-admin/super-admin').then((m) => m.SuperAdminComponent),
        canActivate: [superAdminGuard],
      },
      {
        path: 'test',
        loadComponent: () => import('./pages/test/test').then((m) => m.TestComponent),
      },
      {
        path: 'add-feedback',
        loadComponent: () =>
          import('./pages/feedback-submission/feedback-submission').then(
            (m) => m.FeedbackSubmissionComponent,
          ),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./pages/profile/my-profile').then((m) => m.MyProfileComponent),
      },
      {
        path: 'gym',
        loadChildren: () => import('./gym/gym.routes').then((m) => m.GYM_ROUTES),
      },
      {
        path: ':page',
        loadComponent: () =>
          import('./pages/custom-page/custom-page').then((m) => m.CustomPageComponent),
      },
    ],
  },
  // 3. System callback & error routes (must precede dynamic :slug routes)
  {
    path: 'auth/google/callback',
    loadComponent: () =>
      import('./pages/auth-callback/auth-callback').then((m) => m.AuthCallbackComponent),
  },
  {
    path: '404',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFoundComponent),
  },
  // 4. Dynamic multi-tenant customer website routes (supports unlimited slugs)
  {
    path: ':slug/admin',
    loadComponent: () =>
      import('./pages/customer-admin/customer-admin').then((m) => m.CustomerAdminComponent),
  },
  {
    path: ':slug/admin/:section',
    loadComponent: () =>
      import('./pages/customer-admin/customer-admin').then((m) => m.CustomerAdminComponent),
  },
  {
    path: ':slug/:page',
    loadComponent: () =>
      import('./pages/customer-website/customer-website').then((m) => m.CustomerWebsiteComponent),
  },
  {
    path: ':slug',
    loadComponent: () =>
      import('./pages/customer-website/customer-website').then((m) => m.CustomerWebsiteComponent),
  },
  // 5. Fallback 404 (never redirects unknown URLs to /official)
  {
    path: '**',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFoundComponent),
  },
];
