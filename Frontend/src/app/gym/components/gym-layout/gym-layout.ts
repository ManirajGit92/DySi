import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Subscription, filter } from 'rxjs';

import { GymDataService } from '../../services/gym-data.service';
import { GymHeaderComponent } from '../gym-header/gym-header';
import { GymSidebarComponent } from '../gym-sidebar/gym-sidebar';

@Component({
  selector: 'app-gym-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, GymSidebarComponent, GymHeaderComponent],
  template: `
    <div class="gym-shell" [class.is-collapsed]="sidebarCollapsed()">
      <app-gym-sidebar
        [mobileOpen]="mobileMenuOpen()"
        [collapsed]="sidebarCollapsed()"
        (closeMobile)="mobileMenuOpen.set(false)"
      />

      <div class="gym-main">
        <app-gym-header
          [pageTitle]="pageTitle()"
          [pageSubtitle]="pageSubtitle()"
          [isDashboard]="isDashboard()"
          (toggleMobile)="mobileMenuOpen.set(!mobileMenuOpen())"
          (toggleCollapse)="sidebarCollapsed.set(!sidebarCollapsed())"
        />

        <!-- Breadcrumbs & Sync Banner -->
        <div class="gym-subbar">
          <nav class="gym-breadcrumbs" aria-label="Breadcrumb">
            <a routerLink="/official/gym">Dysi Gym</a>
            @if (!isDashboard()) {
              <i class="fa-solid fa-chevron-right"></i>
              <span>{{ pageTitle() }}</span>
            }
          </nav>

          <div class="gym-sync-status">
            @if (gymData.isSyncing()) {
              <span class="sync-pill is-saving"><i class="fa-solid fa-rotate fa-spin"></i> Saving to Firestore...</span>
            } @else if (gymData.dataSourceMode() === 'firestore') {
              <span class="sync-pill is-live"><i class="fa-solid fa-cloud-check"></i> Cloud Synced</span>
            } @else {
              <span class="sync-pill is-preview"><i class="fa-solid fa-flask"></i> Preview Mode (Sign in to sync)</span>
            }
          </div>
        </div>

        <main class="gym-content">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .gym-shell {
      min-height: 100vh;
      background: radial-gradient(circle at top right, #ede9fe 0%, #f5f3ff 36%, #f8f7ff 100%);
      display: flex;
    }
    .gym-main {
      flex: 1;
      min-width: 0;
      margin-left: 242px;
      display: flex;
      flex-direction: column;
      transition: margin-left 0.22s ease;
    }
    .gym-shell.is-collapsed .gym-main { margin-left: 76px; }

    .gym-subbar {
      display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
      padding: 0.55rem 1.5rem 0; flex-wrap: wrap;
    }
    .gym-breadcrumbs {
      display: inline-flex; align-items: center; gap: 0.45rem;
      font-size: 0.75rem; font-weight: 600; color: #64748b;
    }
    .gym-breadcrumbs a { color: #7c3aed; text-decoration: none; font-weight: 700; }
    .gym-breadcrumbs i { font-size: 0.62rem; color: #94a3b8; }

    .sync-pill {
      display: inline-flex; align-items: center; gap: 0.35rem;
      padding: 0.2rem 0.65rem; border-radius: 999px;
      font-size: 0.71rem; font-weight: 700;
    }
    .sync-pill.is-live { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
    .sync-pill.is-saving { background: #ede9fe; color: #6d28d9; border: 1px solid #c4b5fd; }
    .sync-pill.is-preview { background: #fef3c7; color: #b45309; border: 1px solid #fde68a; }

    .gym-content {
      padding: 1rem 1.5rem 2.25rem;
      max-width: 1520px;
      width: 100%;
      margin: 0 auto;
    }

    @media (max-width: 1024px) {
      .gym-main, .gym-shell.is-collapsed .gym-main { margin-left: 0; }
      .gym-content { padding: 0.9rem 1rem 2rem; }
      .gym-subbar { padding: 0.5rem 1rem 0; }
    }
  `],
})
export class GymLayoutComponent implements OnInit, OnDestroy {
  readonly gymData = inject(GymDataService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private sub?: Subscription;

  readonly mobileMenuOpen = signal(false);
  readonly sidebarCollapsed = signal(false);
  readonly pageTitle = signal('Dashboard');
  readonly pageSubtitle = signal('Track your workouts, progress, nutrition, and achieve your fitness goals.');
  readonly isDashboard = signal(true);

  ngOnInit(): void {
    this.syncRouteMeta();
    this.sub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(() => this.syncRouteMeta());
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  private syncRouteMeta(): void {
    let current = this.route.firstChild;
    while (current?.firstChild) {
      current = current.firstChild;
    }
    const data = current?.snapshot.data || {};
    this.pageTitle.set(data['title'] || 'Dashboard');
    this.pageSubtitle.set(data['subtitle'] || 'Dysi Gym Client Fitness Tracker');
    this.isDashboard.set(!data['title'] || data['title'] === 'Dashboard');
  }
}
