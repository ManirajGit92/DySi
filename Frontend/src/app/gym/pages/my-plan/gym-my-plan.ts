import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { GymModalComponent } from '../../components/gym-modal/gym-modal';
import { GymDataService } from '../../services/gym-data.service';
import { GymWorkoutService } from '../../services/gym-workout.service';

@Component({
  selector: 'app-gym-my-plan',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, GymModalComponent],
  template: `
    <div class="gp-page">
      @if (plan(); as p) {
        <!-- Hero Membership Card -->
        <section class="gp-hero">
          <div class="gp-hero-left">
            <span class="gp-tier-pill">{{ p.tier }}</span>
            <h2>{{ p.planName }}</h2>
            <p>Active from {{ p.startDate | date: 'mediumDate' }} to {{ p.expiryDate | date: 'mediumDate' }}</p>
            <div class="gp-hero-actions">
              <button type="button" class="gp-btn-light" (click)="showPlanDetails.set(true)">
                <i class="fa-regular fa-eye"></i> View Plan
              </button>
              <button type="button" class="gp-btn-light" (click)="downloadPlan()">
                <i class="fa-solid fa-download"></i> Download Plan
              </button>
              <button type="button" class="gp-btn-accent" (click)="showTrainerModal.set(true)">
                <i class="fa-regular fa-comment-dots"></i> Contact Trainer
              </button>
            </div>
          </div>

          <div class="gp-hero-right">
            <span class="gp-status-badge">{{ p.status }}</span>
            <div class="gp-target-box">
              <span>Monthly Workout Target</span>
              <strong>{{ p.completedThisMonth }} / {{ p.monthlyWorkoutTarget }} Sessions</strong>
              <div class="gp-bar">
                <div class="gp-bar-fill" [style.width.%]="monthlyPct()"></div>
              </div>
              <small>{{ monthlyPct() }}% achieved this month</small>
            </div>
          </div>
        </section>

        <!-- Main Grid -->
        <div class="gp-grid">
          <!-- Assigned Trainer -->
          <div class="g-card">
            <div class="g-card-head">
              <h3><i class="fa-solid fa-user-tie"></i> Assigned Trainer</h3>
            </div>
            <div class="gp-trainer">
              <img [src]="p.trainer.avatarUrl" [alt]="p.trainer.name" />
              <div>
                <h4>{{ p.trainer.name }}</h4>
                <p>{{ p.trainer.specialty }}</p>
                <div class="gp-trainer-meta">
                  <span><i class="fa-regular fa-envelope"></i> {{ p.trainer.email }}</span>
                  <span><i class="fa-solid fa-phone"></i> {{ p.trainer.phone }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Nutrition Plan & Renewal -->
          <div class="g-card">
            <div class="g-card-head">
              <h3><i class="fa-solid fa-utensils"></i> Nutrition Plan</h3>
              <a routerLink="/gym/nutrition" class="g-link-btn">Open Tracker <i class="fa-solid fa-arrow-right"></i></a>
            </div>
            <h4 class="gp-sub-title">{{ p.nutritionPlanName }}</h4>
            <p class="gp-muted">{{ p.nutritionSummary }}</p>
            <div class="gp-renewal-box">
              <div>
                <span>Next Renewal</span>
                <strong>₹{{ p.renewalAmount | number }}</strong>
                <small>Due {{ p.expiryDate | date: 'mediumDate' }} · {{ p.autoRenew ? 'Auto-renew enabled' : 'Manual renewal' }}</small>
              </div>
              <a routerLink="/official/gym/payments" class="g-btn-outline">Billing</a>
            </div>
          </div>

          <!-- Weekly Training Schedule -->
          <div class="g-card">
            <div class="g-card-head">
              <h3><i class="fa-regular fa-calendar"></i> Weekly Training Schedule</h3>
              <a routerLink="/official/gym/workouts" class="g-link-btn">All Workouts <i class="fa-solid fa-arrow-right"></i></a>
            </div>
            <div class="gp-sched-list">
              @for (item of weeklySchedule(); track item.day) {
                <div class="gp-sched-row">
                  <span class="gp-day">{{ item.day }}</span>
                  <span class="gp-title">{{ item.title }}</span>
                  <span class="g-pill" [class.is-green]="item.status === 'completed'" [class.is-gray]="item.status === 'rest'">
                    {{ item.status | titlecase }}
                  </span>
                </div>
              }
            </div>
          </div>

          <!-- Plan Benefits -->
          <div class="g-card">
            <div class="g-card-head">
              <h3><i class="fa-solid fa-sparkles"></i> Included Plan Benefits</h3>
            </div>
            <ul class="gp-benefits">
              @for (b of p.benefits; track b) {
                <li><i class="fa-solid fa-circle-check"></i> {{ b }}</li>
              }
            </ul>
          </div>
        </div>

        <!-- View Plan Modal -->
        <app-gym-modal
          [open]="showPlanDetails()"
          [title]="p.planName"
          subtitle="Complete membership & training overview"
          icon="fa-regular fa-clipboard"
          (close)="showPlanDetails.set(false)"
        >
          <p class="gp-muted">Your plan includes {{ p.monthlyWorkoutTarget }} guided sessions per month under {{ p.trainer.name }}, paired with the {{ p.nutritionPlanName }} protocol.</p>
          <ul class="gp-benefits">
            @for (b of p.benefits; track b) {
              <li><i class="fa-solid fa-circle-check"></i> {{ b }}</li>
            }
          </ul>
          <div class="g-modal-actions">
            <button type="button" class="g-btn-primary" (click)="showPlanDetails.set(false)">Close</button>
          </div>
        </app-gym-modal>

        <!-- Contact Trainer Modal -->
        <app-gym-modal
          [open]="showTrainerModal()"
          [title]="'Message ' + p.trainer.name"
          subtitle="Direct trainer communication"
          icon="fa-regular fa-comment-dots"
          (close)="showTrainerModal.set(false)"
        >
          <div class="g-field">
            <label>Your Message</label>
            <textarea rows="4" [(ngModel)]="trainerMessage" placeholder="Ask about exercise form, schedule adjustments, or nutrition targets..."></textarea>
          </div>
          @if (messageSent()) {
            <p class="gp-sent-note"><i class="fa-solid fa-circle-check"></i> Message sent to {{ p.trainer.name }}!</p>
          }
          <div class="g-modal-actions">
            <button type="button" class="g-btn-outline" (click)="showTrainerModal.set(false)">Close</button>
            <button type="button" class="g-btn-primary" (click)="sendTrainerMessage()">Send Message</button>
          </div>
        </app-gym-modal>
      }
    </div>
  `,
  styleUrl: '../../styles/_gym-shared.scss',
  styles: [`
    .gp-page { display: flex; flex-direction: column; gap: 1.15rem; }
    .gp-hero {
      background: linear-gradient(135deg, #4c1d95 0%, #6d28d9 52%, #7c3aed 100%);
      border-radius: 20px; padding: 1.5rem 1.75rem; color: #fff;
      display: grid; grid-template-columns: 1.35fr 0.9fr; gap: 1.25rem; align-items: center;
      box-shadow: 0 12px 32px rgba(76, 29, 149, 0.24);
    }
    .gp-tier-pill {
      display: inline-flex; padding: 0.22rem 0.7rem; border-radius: 999px;
      background: rgba(255, 255, 255, 0.2); font-size: 0.74rem; font-weight: 700;
    }
    .gp-hero h2 { margin: 0.45rem 0 0.25rem; font-size: 1.55rem; font-weight: 800; color: #fff; }
    .gp-hero p { margin: 0; font-size: 0.85rem; color: rgba(237, 233, 254, 0.9); }
    .gp-hero-actions { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1rem; }
    .gp-btn-light {
      display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.55rem 1rem;
      border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.35);
      background: rgba(255, 255, 255, 0.14); color: #fff; font-size: 0.82rem; font-weight: 700; cursor: pointer;
    }
    .gp-btn-accent {
      display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.55rem 1rem;
      border-radius: 10px; border: none; background: #ffffff; color: #5b21b6;
      font-size: 0.82rem; font-weight: 800; cursor: pointer;
    }
    .gp-hero-right { display: flex; flex-direction: column; gap: 0.65rem; align-items: flex-end; }
    .gp-status-badge {
      padding: 0.25rem 0.75rem; border-radius: 999px; background: #10b981;
      color: #fff; font-size: 0.74rem; font-weight: 800;
    }
    .gp-target-box {
      width: 100%; background: rgba(255, 255, 255, 0.14); border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 14px; padding: 0.95rem 1.1rem; display: flex; flex-direction: column; gap: 0.35rem;
    }
    .gp-target-box span { font-size: 0.74rem; color: rgba(237, 233, 254, 0.85); }
    .gp-target-box strong { font-size: 1.05rem; }
    .gp-target-box small { font-size: 0.72rem; color: rgba(237, 233, 254, 0.85); }
    .gp-bar { width: 100%; height: 8px; border-radius: 999px; background: rgba(255, 255, 255, 0.22); overflow: hidden; }
    .gp-bar-fill { height: 100%; border-radius: 999px; background: #34d399; }

    .gp-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem; }
    .gp-trainer { display: flex; gap: 1rem; align-items: center; }
    .gp-trainer img { width: 72px; height: 72px; border-radius: 16px; object-fit: cover; }
    .gp-trainer h4 { margin: 0; font-size: 1rem; color: #1e1b4b; }
    .gp-trainer p { margin: 0.2rem 0 0.5rem; font-size: 0.8rem; color: #64748b; }
    .gp-trainer-meta { display: flex; flex-direction: column; gap: 0.2rem; font-size: 0.78rem; color: #475569; }
    .gp-trainer-meta i { color: #7c3aed; width: 16px; }
    .gp-sub-title { margin: 0 0 0.3rem; font-size: 0.96rem; color: #1e1b4b; }
    .gp-muted { margin: 0; font-size: 0.83rem; color: #64748b; line-height: 1.5; }
    .gp-renewal-box {
      margin-top: 1rem; padding: 0.85rem 1rem; border-radius: 13px;
      background: #f5f3ff; border: 1px solid #e4ddf9;
      display: flex; justify-content: space-between; align-items: center; gap: 0.75rem;
    }
    .gp-renewal-box span { display: block; font-size: 0.72rem; color: #6d28d9; font-weight: 700; }
    .gp-renewal-box strong { display: block; font-size: 1.15rem; color: #1e1b4b; }
    .gp-renewal-box small { font-size: 0.72rem; color: #64748b; }

    .gp-sched-list { display: flex; flex-direction: column; }
    .gp-sched-row {
      display: grid; grid-template-columns: 48px 1fr auto; align-items: center;
      padding: 0.58rem 0.25rem; border-bottom: 1px solid #f3eefe; font-size: 0.84rem;
    }
    .gp-sched-row:last-child { border-bottom: none; }
    .gp-day { font-weight: 800; color: #1e1b4b; }
    .gp-title { color: #475569; font-weight: 600; }

    .gp-benefits { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.6rem; }
    .gp-benefits li { display: flex; align-items: center; gap: 0.55rem; font-size: 0.84rem; color: #334155; font-weight: 600; }
    .gp-benefits i { color: #10b981; }
    .gp-sent-note { margin: 0.75rem 0 0; color: #15803d; font-size: 0.82rem; font-weight: 700; }

    @media (max-width: 900px) {
      .gp-hero, .gp-grid { grid-template-columns: 1fr; }
      .gp-hero-right { align-items: stretch; }
    }
  `],
})
export class GymMyPlanComponent {
  private readonly gymData = inject(GymDataService);
  private readonly workoutService = inject(GymWorkoutService);

  readonly plan = this.gymData.plan;
  readonly weeklySchedule = this.workoutService.weeklySchedule;
  readonly showPlanDetails = signal(false);
  readonly showTrainerModal = signal(false);
  readonly messageSent = signal(false);
  trainerMessage = '';

  readonly monthlyPct = computed(() => {
    const p = this.plan();
    return Math.min(100, Math.round((p.completedThisMonth / Math.max(1, p.monthlyWorkoutTarget)) * 100));
  });

  downloadPlan(): void {
    const p = this.plan();
    const text = [
      `Dysi Gym — Membership & Training Plan`,
      `Plan: ${p.planName} (${p.tier})`,
      `Validity: ${p.startDate} to ${p.expiryDate}`,
      `Trainer: ${p.trainer.name} (${p.trainer.email})`,
      `Nutrition: ${p.nutritionPlanName} — ${p.nutritionSummary}`,
      ``,
      `Benefits:`,
      ...p.benefits.map((b) => `- ${b}`),
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Dysi-Gym-Plan-${p.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  sendTrainerMessage(): void {
    if (!this.trainerMessage.trim()) return;
    this.messageSent.set(true);
    this.trainerMessage = '';
  }
}
