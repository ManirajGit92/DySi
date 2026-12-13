import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { GymDataService } from '../../services/gym-data.service';

export interface GymNavItem {
  label: string;
  route: string;
  icon: string;
  exact?: boolean;
}

@Component({
  selector: 'app-gym-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <aside class="gym-sidebar" [class.is-open]="mobileOpen" [class.is-collapsed]="collapsed">
      <!-- Brand -->
      <div class="gs-brand">
        <a routerLink="/official/gym" class="gs-brand-link" (click)="closeMobile.emit()">
          <span class="gs-logo">
            <i class="fa-solid fa-dumbbell"></i>
          </span>
          @if (!collapsed) {
            <span class="gs-brand-copy">
              <strong>Dysi Gym</strong>
              <span>Client Fitness Tracker</span>
            </span>
          }
        </a>
        <button
          type="button"
          class="gs-close-mobile"
          (click)="closeMobile.emit()"
          aria-label="Close navigation"
        >
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <!-- Member Profile Card -->
      @if (profile(); as p) {
        <div class="gs-member" [class.is-compact]="collapsed">
          <div class="gs-avatar-wrap">
            @if (p.avatarUrl) {
              <img [src]="p.avatarUrl" [alt]="p.fullName" class="gs-avatar" />
            } @else {
              <span class="gs-avatar-fallback">{{ getInitials(p.fullName) }}</span>
            }
            <span class="gs-status-dot"></span>
          </div>
          @if (!collapsed) {
            <div class="gs-member-info">
              <span class="gs-status-pill">{{ p.membershipStatus }}</span>
              <strong>{{ p.fullName }}</strong>
              <small>Client ID: {{ p.memberId }}</small>
            </div>
          }
        </div>
      }

      <!-- Navigation Links -->
      <nav class="gs-nav" aria-label="Gym Navigation">
        @for (item of navItems; track item.route) {
          <a
            [routerLink]="item.route"
            routerLinkActive="is-active"
            [routerLinkActiveOptions]="{ exact: !!item.exact }"
            class="gs-nav-item"
            [title]="item.label"
            (click)="closeMobile.emit()"
          >
            <i [class]="item.icon"></i>
            @if (!collapsed) {
              <span>{{ item.label }}</span>
            }
          </a>
        }
      </nav>

      <!-- Bottom Decorative Dumbbell Art -->
      @if (!collapsed) {
        <div class="gs-bottom-art" aria-hidden="true">
          <svg viewBox="0 0 220 115" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="gsDumbbell" x1="0" y1="0" x2="220" y2="115" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#c4b5fd" stop-opacity="0.38" />
                <stop offset="100%" stop-color="#7c3aed" stop-opacity="0.14" />
              </linearGradient>
            </defs>
            <path d="M0 78 Q95 38 220 74 L220 115 L0 115 Z" fill="url(#gsDumbbell)" />
            <g transform="translate(26, 42) rotate(-14)" opacity="0.45">
              <rect x="0" y="6" width="12" height="32" rx="4" fill="#c4b5fd" />
              <rect x="14" y="1" width="14" height="42" rx="5" fill="#ddd6fe" />
              <rect x="28" y="17" width="64" height="10" rx="4" fill="#ede9fe" />
              <rect x="92" y="1" width="14" height="42" rx="5" fill="#ddd6fe" />
              <rect x="108" y="6" width="12" height="32" rx="4" fill="#c4b5fd" />
            </g>
          </svg>
        </div>
      }
    </aside>

    @if (mobileOpen) {
      <div class="gs-backdrop" (click)="closeMobile.emit()"></div>
    }
  `,
  styles: [`
    .gym-sidebar {
      width: 242px;
      height: 100vh;
      position: fixed;
      top: 0;
      left: 0;
      z-index: 1050;
      background: linear-gradient(180deg, #27125c 0%, #38187d 52%, #481d96 100%);
      color: #ffffff;
      display: flex;
      flex-direction: column;
      padding: 1.1rem 0.78rem 0;
      box-shadow: 6px 0 28px rgba(30, 17, 69, 0.16);
      transition: width 0.22s ease, transform 0.24s ease;
      overflow: hidden;
    }
    .gym-sidebar.is-collapsed { width: 76px; }

    .gs-brand {
      display: flex; align-items: center; justify-content: space-between;
      padding: 0.15rem 0.35rem 1rem;
    }
    .gs-brand-link {
      display: flex; align-items: center; gap: 0.7rem; text-decoration: none; color: inherit;
    }
    .gs-logo {
      width: 38px; height: 38px; border-radius: 12px;
      background: linear-gradient(135deg, #a855f7, #7c3aed);
      display: grid; place-items: center; font-size: 1.05rem; color: #fff;
      box-shadow: 0 6px 16px rgba(124, 58, 237, 0.45); flex-shrink: 0;
    }
    .gs-brand-copy { display: flex; flex-direction: column; line-height: 1.15; }
    .gs-brand-copy strong { font-size: 1.06rem; font-weight: 800; letter-spacing: -0.02em; }
    .gs-brand-copy span { font-size: 0.7rem; color: rgba(237, 233, 254, 0.78); font-weight: 500; }

    .gs-close-mobile {
      display: none; width: 32px; height: 32px; border-radius: 9px; border: none;
      background: rgba(255, 255, 255, 0.12); color: #fff; cursor: pointer;
    }

    .gs-member {
      display: flex; align-items: center; gap: 0.7rem;
      padding: 0.72rem 0.65rem; margin-bottom: 0.75rem;
      border-radius: 14px; background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.12);
    }
    .gs-member.is-compact { justify-content: center; padding: 0.5rem; }
    .gs-avatar-wrap { position: relative; flex-shrink: 0; }
    .gs-avatar, .gs-avatar-fallback {
      width: 44px; height: 44px; border-radius: 50%; object-fit: cover;
      border: 2px solid rgba(196, 181, 253, 0.7); display: grid; place-items: center;
      background: linear-gradient(135deg, #8b5cf6, #6366f1); color: #fff; font-weight: 800; font-size: 0.9rem;
    }
    .gs-status-dot {
      position: absolute; right: 1px; bottom: 1px; width: 10px; height: 10px;
      border-radius: 50%; background: #22c55e; border: 2px solid #2e1568;
    }
    .gs-member-info { display: flex; flex-direction: column; min-width: 0; line-height: 1.25; }
    .gs-status-pill {
      display: inline-flex; align-self: flex-start; padding: 0.1rem 0.45rem;
      border-radius: 999px; background: #10b981; color: #ffffff;
      font-size: 0.63rem; font-weight: 800; margin-bottom: 0.18rem;
    }
    .gs-member-info strong {
      font-size: 0.88rem; font-weight: 800; color: #fff;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .gs-member-info small { font-size: 0.7rem; color: rgba(237, 233, 254, 0.74); }

    .gs-nav {
      display: flex; flex-direction: column; gap: 0.22rem;
      overflow-y: auto; flex: 1; padding-right: 2px; position: relative; z-index: 2;
    }
    .gs-nav::-webkit-scrollbar { width: 4px; }
    .gs-nav::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.18); border-radius: 999px; }

    .gs-nav-item {
      display: flex; align-items: center; gap: 0.72rem;
      padding: 0.62rem 0.85rem; border-radius: 11px;
      color: rgba(237, 233, 254, 0.85); text-decoration: none;
      font-size: 0.84rem; font-weight: 600; transition: all 0.18s ease;
    }
    .gym-sidebar.is-collapsed .gs-nav-item { justify-content: center; padding: 0.68rem; }
    .gs-nav-item i { width: 18px; text-align: center; font-size: 0.92rem; flex-shrink: 0; }
    .gs-nav-item:hover:not(.is-active) { background: rgba(255, 255, 255, 0.1); color: #ffffff; }
    .gs-nav-item.is-active {
      background: linear-gradient(135deg, #9333ea 0%, #7c3aed 55%, #6366f1 100%);
      color: #ffffff; box-shadow: 0 8px 18px rgba(124, 58, 237, 0.42);
    }

    .gs-bottom-art {
      margin: auto -0.78rem 0; height: 95px; pointer-events: none; flex-shrink: 0;
    }
    .gs-bottom-art svg { width: 100%; height: 100%; display: block; }

    .gs-backdrop {
      display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.48);
      backdrop-filter: blur(3px); z-index: 1040;
    }

    @media (max-width: 1024px) {
      .gym-sidebar { transform: translateX(-100%); width: 256px !important; }
      .gym-sidebar.is-open { transform: translateX(0); }
      .gs-close-mobile { display: grid; place-items: center; }
      .gs-backdrop { display: block; }
    }
  `],
})
export class GymSidebarComponent {
  private readonly gymData = inject(GymDataService);

  @Input() mobileOpen = false;
  @Input() collapsed = false;
  @Output() closeMobile = new EventEmitter<void>();

  readonly profile = this.gymData.profile;

  readonly navItems: GymNavItem[] = [
    { label: 'Dashboard', route: '/official/gym', icon: 'fa-solid fa-house', exact: true },
    { label: 'My Plan', route: '/official/gym/my-plan', icon: 'fa-regular fa-clipboard' },
    { label: 'Workouts', route: '/official/gym/workouts', icon: 'fa-solid fa-dumbbell' },
    { label: 'Progress & Metrics', route: '/official/gym/progress', icon: 'fa-solid fa-chart-column' },
    { label: 'Nutrition & Diet', route: '/official/gym/nutrition', icon: 'fa-solid fa-utensils' },
    { label: 'Body Composition', route: '/official/gym/body-composition', icon: 'fa-regular fa-user' },
    { label: 'Goals', route: '/official/gym/goals', icon: 'fa-solid fa-bullseye' },
    { label: 'Attendance', route: '/official/gym/attendance', icon: 'fa-regular fa-calendar-check' },
    { label: 'Bookings', route: '/official/gym/bookings', icon: 'fa-regular fa-calendar-plus' },
    { label: 'Payments', route: '/official/gym/payments', icon: 'fa-regular fa-credit-card' },
    { label: 'Reports', route: '/official/gym/reports', icon: 'fa-regular fa-file-lines' },
    { label: 'Settings', route: '/official/gym/settings', icon: 'fa-solid fa-gear' },
  ];

  getInitials(name: string): string {
    return (
      name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase() || '')
        .join('') || 'DG'
    );
  }
}
