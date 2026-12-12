import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { GymDataService } from '../../services/gym-data.service';

@Component({
  selector: 'app-gym-header',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <header class="gym-header">
      <div class="gh-left">
        <button type="button" class="gh-menu-btn" (click)="toggleMobile.emit()" aria-label="Toggle menu">
          <i class="fa-solid fa-bars"></i>
        </button>
        <button type="button" class="gh-collapse-btn" (click)="toggleCollapse.emit()" title="Toggle sidebar">
          <i class="fa-solid fa-bars-staggered"></i>
        </button>

        <div class="gh-title-block">
          @if (isDashboard) {
            <h1>
              <span class="gh-wave" aria-hidden="true">👋</span>
              Welcome back, {{ firstName() }}!
            </h1>
            <p>Track your workouts, progress, nutrition, and achieve your fitness goals.</p>
          } @else {
            <h1>{{ pageTitle }}</h1>
            <p>{{ pageSubtitle }}</p>
          }
        </div>
      </div>

      <div class="gh-right">
        <!-- Global Search -->
        <div class="gh-search">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input
            type="text"
            placeholder="Search workouts, meals..."
            [ngModel]="gymData.globalSearch()"
            (ngModelChange)="gymData.globalSearch.set($event)"
          />
        </div>

        <!-- Date Selector -->
        <label class="gh-date-pill" title="Select active date">
          <i class="fa-regular fa-calendar"></i>
          <input
            type="date"
            [ngModel]="gymData.selectedDate()"
            (ngModelChange)="gymData.selectedDate.set($event)"
          />
        </label>

        <!-- Notifications -->
        <button type="button" class="gh-icon-btn" (click)="showNotifs.set(!showNotifs())" aria-label="Notifications">
          <i class="fa-regular fa-bell"></i>
          <span class="gh-badge-dot"></span>
        </button>

        <!-- User Profile Dropdown -->
        <div class="gh-user-wrap">
          <button type="button" class="gh-user-btn" (click)="showMenu.set(!showMenu())">
            @if (profile().avatarUrl) {
              <img [src]="profile().avatarUrl" [alt]="profile().fullName" class="gh-avatar" />
            } @else {
              <span class="gh-avatar-init">{{ initials() }}</span>
            }
            <span class="gh-user-name">{{ firstName() }}</span>
            <i class="fa-solid fa-chevron-down gh-caret"></i>
          </button>

          @if (showMenu()) {
            <div class="gh-dropdown" (mouseleave)="showMenu.set(false)">
              <div class="gh-dd-head">
                <strong>{{ profile().fullName }}</strong>
                <span>{{ profile().email }}</span>
              </div>
              <a routerLink="/official/gym/settings" class="gh-dd-item" (click)="showMenu.set(false)">
                <i class="fa-solid fa-sliders"></i> Profile Settings
              </a>
              <a routerLink="/official/gym/my-plan" class="gh-dd-item" (click)="showMenu.set(false)">
                <i class="fa-regular fa-id-badge"></i> My Membership Plan
              </a>
              <a routerLink="/" class="gh-dd-item" (click)="showMenu.set(false)">
                <i class="fa-solid fa-globe"></i> Back to Dysi Website
              </a>
              <button type="button" class="gh-dd-item is-danger" (click)="onLogout()">
                <i class="fa-solid fa-arrow-right-from-bracket"></i> Logout
              </button>
            </div>
          }
        </div>
      </div>

      @if (showNotifs()) {
        <div class="gh-notif-panel" (mouseleave)="showNotifs.set(false)">
          <div class="gh-notif-head">
            <strong>Notifications</strong>
            <button type="button" (click)="showNotifs.set(false)">Close</button>
          </div>
          <div class="gh-notif-item">
            <i class="fa-solid fa-dumbbell"></i>
            <div>
              <strong>Today's Workout Ready</strong>
              <span>Upper Body Strength · 50 mins scheduled.</span>
            </div>
          </div>
          <div class="gh-notif-item">
            <i class="fa-solid fa-trophy"></i>
            <div>
              <strong>Weight Goal Achieved!</strong>
              <span>You hit your 65.0 kg target milestone.</span>
            </div>
          </div>
          <div class="gh-notif-item">
            <i class="fa-regular fa-credit-card"></i>
            <div>
              <strong>Upcoming Renewal</strong>
              <span>December membership invoice due on Dec 05.</span>
            </div>
          </div>
        </div>
      }
    </header>
  `,
  styles: [`
    .gym-header {
      position: sticky; top: 0; z-index: 900;
      display: flex; align-items: center; justify-content: space-between; gap: 1rem;
      padding: 0.9rem 1.5rem; background: rgba(255, 255, 255, 0.92);
      backdrop-filter: blur(12px); border-bottom: 1px solid #ece7fb;
      flex-wrap: wrap;
    }
    .gh-left { display: flex; align-items: center; gap: 0.75rem; min-width: 0; }
    .gh-menu-btn, .gh-collapse-btn {
      width: 36px; height: 36px; border-radius: 10px; border: 1px solid #e7e2f8;
      background: #faf8ff; color: #5b21b6; display: grid; place-items: center; cursor: pointer;
    }
    .gh-menu-btn { display: none; }
    .gh-title-block h1 {
      margin: 0; font-size: 1.25rem; font-weight: 800; color: #1e1b4b;
      letter-spacing: -0.02em; display: flex; align-items: center; gap: 0.45rem;
    }
    .gh-title-block p { margin: 0.12rem 0 0; font-size: 0.78rem; color: #64748b; }

    .gh-right { display: flex; align-items: center; gap: 0.65rem; flex-wrap: wrap; margin-left: auto; }
    .gh-search {
      position: relative; width: 210px;
    }
    .gh-search i {
      position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%);
      color: #8b5cf6; font-size: 0.8rem;
    }
    .gh-search input {
      width: 100%; height: 36px; padding: 0 0.8rem 0 2.1rem;
      border-radius: 10px; border: 1px solid #e4ddf9; background: #faf8ff;
      font-size: 0.8rem; color: #1e1b4b; outline: none;
    }
    .gh-search input:focus { border-color: #7c3aed; background: #fff; }

    .gh-date-pill {
      display: inline-flex; align-items: center; gap: 0.45rem;
      height: 36px; padding: 0 0.75rem; border-radius: 10px;
      border: 1px solid #e4ddf9; background: #ffffff; color: #1e1b4b;
      font-size: 0.8rem; font-weight: 600; cursor: pointer;
    }
    .gh-date-pill i { color: #7c3aed; }
    .gh-date-pill input {
      border: none; background: transparent; color: #1e1b4b; font-size: 0.79rem;
      font-weight: 700; font-family: inherit; outline: none; cursor: pointer;
    }

    .gh-icon-btn {
      position: relative; width: 36px; height: 36px; border-radius: 10px;
      border: 1px solid #e4ddf9; background: #ffffff; color: #1e1b4b;
      display: grid; place-items: center; cursor: pointer;
    }
    .gh-badge-dot {
      position: absolute; top: 7px; right: 8px; width: 7px; height: 7px;
      border-radius: 50%; background: #ef4444;
    }

    .gh-user-wrap { position: relative; }
    .gh-user-btn {
      display: inline-flex; align-items: center; gap: 0.5rem;
      padding: 0.25rem 0.75rem 0.25rem 0.3rem; border-radius: 999px;
      border: 1px solid #e4ddf9; background: #ffffff; cursor: pointer;
    }
    .gh-avatar, .gh-avatar-init {
      width: 30px; height: 30px; border-radius: 50%; object-fit: cover;
      background: linear-gradient(135deg, #7c3aed, #6366f1); color: #fff;
      font-size: 0.76rem; font-weight: 800; display: grid; place-items: center;
    }
    .gh-user-name { font-size: 0.82rem; font-weight: 700; color: #1e1b4b; }
    .gh-caret { font-size: 0.68rem; color: #64748b; }

    .gh-dropdown, .gh-notif-panel {
      position: absolute; right: 1.5rem; top: calc(100% + 8px);
      width: 240px; background: #ffffff; border: 1px solid #e7e2f8;
      border-radius: 14px; box-shadow: 0 18px 40px rgba(30, 27, 75, 0.16);
      padding: 0.45rem; z-index: 1100;
    }
    .gh-user-wrap .gh-dropdown { right: 0; }
    .gh-dd-head {
      padding: 0.6rem 0.75rem; border-bottom: 1px solid #f1ecfe;
      display: flex; flex-direction: column; margin-bottom: 0.3rem;
    }
    .gh-dd-head strong { font-size: 0.85rem; color: #1e1b4b; }
    .gh-dd-head span { font-size: 0.72rem; color: #64748b; }
    .gh-dd-item {
      display: flex; align-items: center; gap: 0.55rem; width: 100%;
      padding: 0.55rem 0.75rem; border-radius: 9px; border: none;
      background: transparent; color: #334155; text-decoration: none;
      font-size: 0.8rem; font-weight: 600; cursor: pointer; text-align: left;
    }
    .gh-dd-item:hover { background: #f5f3ff; color: #6d28d9; }
    .gh-dd-item.is-danger { color: #dc2626; }
    .gh-dd-item.is-danger:hover { background: #fef2f2; color: #b91c1c; }

    .gh-notif-panel { width: 300px; padding: 0.75rem; display: flex; flex-direction: column; gap: 0.55rem; }
    .gh-notif-head { display: flex; justify-content: space-between; align-items: center; font-size: 0.85rem; color: #1e1b4b; }
    .gh-notif-head button { border: none; background: transparent; color: #7c3aed; font-size: 0.76rem; font-weight: 700; cursor: pointer; }
    .gh-notif-item {
      display: flex; gap: 0.65rem; padding: 0.55rem; border-radius: 10px; background: #faf8ff;
      font-size: 0.78rem;
    }
    .gh-notif-item i { color: #7c3aed; margin-top: 2px; }
    .gh-notif-item strong { display: block; color: #1e1b4b; }
    .gh-notif-item span { color: #64748b; }

    @media (max-width: 1024px) {
      .gh-menu-btn { display: grid; }
      .gh-collapse-btn { display: none; }
      .gh-search { display: none; }
    }
    @media (max-width: 640px) {
      .gym-header { padding: 0.75rem 1rem; }
      .gh-user-name { display: none; }
    }
  `],
})
export class GymHeaderComponent {
  readonly gymData = inject(GymDataService);
  private readonly router = inject(Router);

  @Input() pageTitle = 'Dashboard';
  @Input() pageSubtitle = '';
  @Input() isDashboard = false;
  @Output() toggleMobile = new EventEmitter<void>();
  @Output() toggleCollapse = new EventEmitter<void>();

  readonly profile = this.gymData.profile;
  readonly showMenu = signal(false);
  readonly showNotifs = signal(false);

  firstName(): string {
    return (this.profile().fullName || 'Member').split(' ')[0];
  }

  initials(): string {
    return (
      this.profile()
        .fullName.split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || '')
        .join('') || 'M'
    );
  }

  async onLogout(): Promise<void> {
    this.showMenu.set(false);
    await this.gymData.logout();
    void this.router.navigate(['/']);
  }
}
