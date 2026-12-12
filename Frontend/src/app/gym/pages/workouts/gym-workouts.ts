import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { GymEmptyStateComponent } from '../../components/gym-empty-state/gym-empty-state';
import { GymDataService } from '../../services/gym-data.service';
import { GymWorkoutService } from '../../services/gym-workout.service';

@Component({
  selector: 'app-gym-workouts',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, GymEmptyStateComponent],
  template: `
    <div class="gw-page">
      <!-- Category Pills & Search -->
      <div class="g-card gw-toolbar">
        <div class="gw-cats">
          <button
            type="button"
            class="gw-cat-pill"
            [class.is-active]="selectedCategory() === 'All'"
            (click)="selectedCategory.set('All')"
          >
            All ({{ workoutService.workouts().length }})
          </button>
          @for (cat of workoutService.categories; track cat) {
            <button
              type="button"
              class="gw-cat-pill"
              [class.is-active]="selectedCategory() === cat"
              (click)="selectedCategory.set(cat)"
            >
              {{ cat }}
            </button>
          }
        </div>

        <div class="gw-search">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input type="text" [(ngModel)]="searchTerm" placeholder="Search workouts or target muscles..." />
        </div>
      </div>

      <!-- Workouts Grid -->
      @if (filteredWorkouts().length) {
        <div class="gw-grid">
          @for (wk of filteredWorkouts(); track wk.id) {
            <article class="g-card gw-card">
              <div class="gw-media">
                <img [src]="wk.imageUrl" [alt]="wk.name" />
                <span class="gw-diff" [class]="'diff-' + wk.difficulty.toLowerCase()">{{ wk.difficulty }}</span>
                <span class="gw-status" [class.is-done]="wk.status === 'Completed'">
                  <i [class]="wk.status === 'Completed' ? 'fa-solid fa-circle-check' : 'fa-regular fa-clock'"></i>
                  {{ wk.status }}
                </span>
              </div>

              <div class="gw-body">
                <span class="g-pill">{{ wk.category }}</span>
                <h3>{{ wk.name }}</h3>
                <p>{{ wk.description }}</p>

                <div class="gw-muscles">
                  @for (m of wk.targetMuscles; track m) {
                    <span>{{ m }}</span>
                  }
                </div>

                <div class="gw-meta">
                  <span><i class="fa-regular fa-clock"></i> {{ wk.durationMinutes }} min</span>
                  <span><i class="fa-solid fa-list-check"></i> {{ wk.exercises.length }} exercises</span>
                  <span><i class="fa-solid fa-fire"></i> {{ wk.caloriesBurnEstimate }} kcal</span>
                </div>

                <a [routerLink]="['/official/gym/workouts', wk.id]" class="g-btn-primary gw-cta">
                  <i class="fa-solid fa-play"></i>
                  {{ wk.status === 'Completed' ? 'Review / Repeat Workout' : 'Start Workout' }}
                </a>
              </div>
            </article>
          }
        </div>
      } @else {
        <app-gym-empty-state
          icon="fa-solid fa-dumbbell"
          title="No matching workouts"
          description="Try clearing your category filter or searching with a different keyword."
          actionLabel="Show All Workouts"
          (actionClick)="resetFilters()"
        />
      }
    </div>
  `,
  styleUrl: '../../styles/_gym-shared.scss',
  styles: [`
    .gw-page { display: flex; flex-direction: column; gap: 1.15rem; }
    .gw-toolbar { display: flex; flex-direction: column; gap: 0.9rem; }
    .gw-cats { display: flex; flex-wrap: wrap; gap: 0.45rem; }
    .gw-cat-pill {
      padding: 0.42rem 0.85rem; border-radius: 999px; border: 1px solid #e4ddf9;
      background: #faf8ff; color: #475569; font-size: 0.78rem; font-weight: 700; cursor: pointer;
    }
    .gw-cat-pill.is-active {
      background: linear-gradient(135deg, #7c3aed, #6366f1); color: #fff; border-color: transparent;
    }
    .gw-search { position: relative; max-width: 360px; }
    .gw-search i { position: absolute; left: 0.85rem; top: 50%; transform: translateY(-50%); color: #7c3aed; font-size: 0.82rem; }
    .gw-search input {
      width: 100%; height: 38px; padding: 0 0.9rem 0 2.25rem; border-radius: 10px;
      border: 1px solid #d8cef5; background: #fff; font-size: 0.83rem; outline: none;
    }

    .gw-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.1rem; }
    .gw-card { padding: 0; overflow: hidden; display: flex; flex-direction: column; }
    .gw-media { position: relative; height: 170px; overflow: hidden; }
    .gw-media img { width: 100%; height: 100%; object-fit: cover; }
    .gw-diff {
      position: absolute; top: 10px; left: 10px; padding: 0.2rem 0.6rem; border-radius: 999px;
      font-size: 0.7rem; font-weight: 800; background: rgba(15, 23, 42, 0.75); color: #fff;
    }
    .gw-status {
      position: absolute; top: 10px; right: 10px; padding: 0.2rem 0.6rem; border-radius: 999px;
      font-size: 0.7rem; font-weight: 800; background: rgba(255, 255, 255, 0.92); color: #475569;
    }
    .gw-status.is-done { background: #dcfce7; color: #15803d; }

    .gw-body { padding: 1.1rem 1.2rem 1.2rem; display: flex; flex-direction: column; gap: 0.55rem; flex: 1; }
    .gw-body h3 { margin: 0.15rem 0 0; font-size: 1.02rem; font-weight: 800; color: #1e1b4b; }
    .gw-body p { margin: 0; font-size: 0.8rem; color: #64748b; line-height: 1.45; }
    .gw-muscles { display: flex; flex-wrap: wrap; gap: 0.35rem; }
    .gw-muscles span {
      padding: 0.16rem 0.55rem; border-radius: 7px; background: #f5f3ff; color: #5b21b6;
      font-size: 0.71rem; font-weight: 700;
    }
    .gw-meta {
      display: flex; justify-content: space-between; font-size: 0.76rem; color: #475569;
      font-weight: 700; padding-top: 0.45rem; border-top: 1px solid #f3eefe; margin-top: auto;
    }
    .gw-meta i { color: #7c3aed; margin-right: 3px; }
    .gw-cta { margin-top: 0.45rem; width: 100%; }

    @media (max-width: 1120px) { .gw-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 680px) { .gw-grid { grid-template-columns: 1fr; } }
  `],
})
export class GymWorkoutsComponent {
  readonly workoutService = inject(GymWorkoutService);
  private readonly gymData = inject(GymDataService);

  readonly selectedCategory = signal<string>('All');
  searchTerm = '';

  readonly filteredWorkouts = computed(() => {
    const cat = this.selectedCategory();
    const q = (this.searchTerm || this.gymData.globalSearch()).toLowerCase().trim();
    return this.workoutService.workouts().filter((w) => {
      const catOk = cat === 'All' || w.category === cat;
      const qOk =
        !q ||
        w.name.toLowerCase().includes(q) ||
        w.category.toLowerCase().includes(q) ||
        w.targetMuscles.some((m) => m.toLowerCase().includes(q));
      return catOk && qOk;
    });
  });

  resetFilters(): void {
    this.selectedCategory.set('All');
    this.searchTerm = '';
  }
}
