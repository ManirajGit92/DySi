import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { ExerciseItem, GymWorkout } from '../../models/workout.model';
import { GymWorkoutService } from '../../services/gym-workout.service';

@Component({
  selector: 'app-gym-workout-details',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="gwd-page">
      <a routerLink="/official/gym/workouts" class="g-link-btn"><i class="fa-solid fa-arrow-left"></i> Back to Workouts</a>

      @if (workout(); as wk) {
        <!-- Top Banner & Live Workout Timer -->
        <section class="gwd-hero">
          <div class="gwd-hero-info">
            <span class="gwd-cat">{{ wk.category }} · {{ wk.difficulty }}</span>
            <h2>{{ wk.name }}</h2>
            <p>{{ wk.description }}</p>
            <div class="gwd-chips">
              <span><i class="fa-regular fa-clock"></i> {{ wk.durationMinutes }} min</span>
              <span><i class="fa-solid fa-fire"></i> {{ wk.caloriesBurnEstimate }} kcal</span>
              <span><i class="fa-solid fa-bullseye"></i> {{ wk.targetMuscles.join(', ') }}</span>
            </div>
          </div>

          <div class="gwd-timer-box">
            <span class="gwd-timer-label">Workout Timer</span>
            <strong class="gwd-timer-val">{{ formatSeconds(elapsedSeconds()) }}</strong>
            <div class="gwd-timer-controls">
              @if (timerState() === 'idle') {
                <button type="button" class="gwd-btn-white" (click)="startTimer()">
                  <i class="fa-solid fa-play"></i> Start
                </button>
              } @else if (timerState() === 'running') {
                <button type="button" class="gwd-btn-white" (click)="pauseTimer()">
                  <i class="fa-solid fa-pause"></i> Pause
                </button>
              } @else {
                <button type="button" class="gwd-btn-white" (click)="startTimer()">
                  <i class="fa-solid fa-play"></i> Resume
                </button>
              }
              <button type="button" class="gwd-btn-green" (click)="completeWorkout()" [disabled]="isSaving()">
                <i class="fa-solid fa-check"></i> {{ isSaving() ? 'Saving...' : 'Complete' }}
              </button>
            </div>
            @if (restSeconds() > 0) {
              <div class="gwd-rest-pill">
                <i class="fa-solid fa-hourglass-half"></i> Rest Timer: <strong>{{ restSeconds() }}s</strong>
                <button type="button" (click)="stopRest()">Skip</button>
              </div>
            }
          </div>
        </section>

        @if (savedBanner()) {
          <div class="gwd-success">
            <i class="fa-solid fa-circle-check"></i> Workout completed and logged to your fitness history!
          </div>
        }

        <!-- Exercise List -->
        <section class="g-card">
          <div class="g-card-head">
            <h3><i class="fa-solid fa-list-check"></i> Exercises ({{ editableExercises().length }})</h3>
          </div>

          <div class="gwd-ex-list">
            @for (ex of editableExercises(); track ex.id; let i = $index) {
              <div class="gwd-ex-card">
                <div class="gwd-ex-head">
                  <div class="gwd-ex-icon"><i [class]="ex.illustrationIcon"></i></div>
                  <div class="gwd-ex-copy">
                    <h4>{{ i + 1 }}. {{ ex.name }}</h4>
                    <span>{{ ex.muscleGroup }} · Target: {{ ex.sets }} sets × {{ ex.reps }} · {{ ex.targetWeightKg }} kg · Rest {{ ex.restSeconds }}s</span>
                  </div>
                  <button type="button" class="g-btn-outline" (click)="startRest(ex.restSeconds)">
                    <i class="fa-solid fa-stopwatch"></i> Rest {{ ex.restSeconds }}s
                  </button>
                </div>

                <p class="gwd-instr">{{ ex.instructions }}</p>
                @if (ex.trainerNotes) {
                  <p class="gwd-note"><i class="fa-solid fa-user-tie"></i> Trainer Note: {{ ex.trainerNotes }}</p>
                }

                <div class="gwd-log-inputs">
                  <div class="g-field">
                    <label>Completed Sets</label>
                    <input type="number" min="0" [(ngModel)]="ex.completedSets" />
                  </div>
                  <div class="g-field">
                    <label>Actual Weight (kg)</label>
                    <input type="number" min="0" step="0.5" [(ngModel)]="ex.actualWeightKg" />
                  </div>
                  <div class="g-field">
                    <label>Actual Reps</label>
                    <input type="text" [(ngModel)]="ex.actualReps" placeholder="e.g. 10, 10, 8" />
                  </div>
                </div>
              </div>
            }
          </div>
        </section>

        <!-- Recent Workout History -->
        <section class="g-card">
          <div class="g-card-head">
            <h3><i class="fa-solid fa-clock-rotate-left"></i> Workout History</h3>
          </div>
          <div class="gwd-history">
            @for (log of workoutService.workoutLogs(); track log.id) {
              <div class="gwd-hist-row">
                <div>
                  <strong>{{ log.workoutName }}</strong>
                  <span>{{ log.date | date: 'mediumDate' }} · {{ log.category }}</span>
                </div>
                <div class="gwd-hist-stats">
                  <span class="g-pill">{{ log.durationMinutes }} min</span>
                  <span class="g-pill is-green">{{ log.caloriesBurned }} kcal</span>
                </div>
              </div>
            }
          </div>
        </section>
      }
    </div>
  `,
  styleUrl: '../../styles/_gym-shared.scss',
  styles: [`
    .gwd-page { display: flex; flex-direction: column; gap: 1.15rem; }
    .gwd-hero {
      background: linear-gradient(135deg, #4c1d95, #7c3aed); border-radius: 20px;
      padding: 1.45rem 1.65rem; color: #fff;
      display: grid; grid-template-columns: 1.35fr 0.85fr; gap: 1.2rem; align-items: center;
    }
    .gwd-cat { font-size: 0.74rem; font-weight: 800; text-transform: uppercase; color: #ddd6fe; letter-spacing: 0.06em; }
    .gwd-hero h2 { margin: 0.3rem 0; font-size: 1.5rem; font-weight: 800; color: #fff; }
    .gwd-hero p { margin: 0; font-size: 0.84rem; color: rgba(237, 233, 254, 0.9); }
    .gwd-chips { display: flex; flex-wrap: wrap; gap: 0.85rem; margin-top: 0.85rem; font-size: 0.78rem; font-weight: 700; }

    .gwd-timer-box {
      background: rgba(255, 255, 255, 0.14); border: 1px solid rgba(255, 255, 255, 0.22);
      border-radius: 16px; padding: 1rem 1.15rem; text-align: center;
      display: flex; flex-direction: column; gap: 0.55rem;
    }
    .gwd-timer-label { font-size: 0.74rem; text-transform: uppercase; letter-spacing: 0.08em; color: #ede9fe; font-weight: 700; }
    .gwd-timer-val { font-size: 2rem; font-weight: 800; font-variant-numeric: tabular-nums; }
    .gwd-timer-controls { display: flex; gap: 0.55rem; justify-content: center; }
    .gwd-btn-white, .gwd-btn-green {
      padding: 0.5rem 1rem; border-radius: 10px; border: none; font-size: 0.82rem; font-weight: 800;
      cursor: pointer; display: inline-flex; align-items: center; gap: 0.4rem;
    }
    .gwd-btn-white { background: #fff; color: #5b21b6; }
    .gwd-btn-green { background: #10b981; color: #fff; }
    .gwd-rest-pill {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem;
      padding: 0.32rem 0.75rem; border-radius: 999px; background: #fef3c7; color: #92400e; font-size: 0.78rem;
    }
    .gwd-rest-pill button { border: none; background: transparent; color: #b45309; font-weight: 800; cursor: pointer; }

    .gwd-success {
      padding: 0.85rem 1.1rem; border-radius: 12px; background: #dcfce7; color: #15803d;
      border: 1px solid #86efac; font-size: 0.85rem; font-weight: 700;
    }

    .gwd-ex-list { display: flex; flex-direction: column; gap: 0.9rem; }
    .gwd-ex-card {
      padding: 1rem 1.1rem; border-radius: 14px; background: #faf8ff; border: 1px solid #ede9fe;
      display: flex; flex-direction: column; gap: 0.55rem;
    }
    .gwd-ex-head { display: flex; align-items: center; gap: 0.8rem; flex-wrap: wrap; }
    .gwd-ex-icon {
      width: 40px; height: 40px; border-radius: 11px; background: #ede9fe; color: #7c3aed;
      display: grid; place-items: center; font-size: 1rem; flex-shrink: 0;
    }
    .gwd-ex-copy { flex: 1; min-width: 180px; }
    .gwd-ex-copy h4 { margin: 0; font-size: 0.94rem; color: #1e1b4b; }
    .gwd-ex-copy span { font-size: 0.76rem; color: #64748b; font-weight: 600; }
    .gwd-instr { margin: 0; font-size: 0.82rem; color: #334155; }
    .gwd-note { margin: 0; font-size: 0.78rem; color: #6d28d9; font-weight: 600; }
    .gwd-log-inputs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.75rem; margin-top: 0.25rem; }

    .gwd-history { display: flex; flex-direction: column; }
    .gwd-hist-row {
      display: flex; justify-content: space-between; align-items: center; gap: 0.75rem;
      padding: 0.65rem 0; border-bottom: 1px solid #f3eefe;
    }
    .gwd-hist-row:last-child { border-bottom: none; }
    .gwd-hist-row strong { display: block; font-size: 0.86rem; color: #1e1b4b; }
    .gwd-hist-row span { font-size: 0.76rem; color: #64748b; }
    .gwd-hist-stats { display: flex; gap: 0.45rem; }

    @media (max-width: 820px) {
      .gwd-hero { grid-template-columns: 1fr; }
      .gwd-log-inputs { grid-template-columns: 1fr; }
    }
  `],
})
export class GymWorkoutDetailsComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  readonly workoutService = inject(GymWorkoutService);

  readonly workout = signal<GymWorkout | undefined>(undefined);
  readonly editableExercises = signal<ExerciseItem[]>([]);
  readonly timerState = signal<'idle' | 'running' | 'paused'>('idle');
  readonly elapsedSeconds = signal(0);
  readonly restSeconds = signal(0);
  readonly isSaving = signal(false);
  readonly savedBanner = signal(false);

  private workoutInterval: any = null;
  private restInterval: any = null;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') || '';
    const found = this.workoutService.getWorkoutById(id) ?? this.workoutService.workouts()[0];
    this.workout.set(found);
    if (found) {
      this.editableExercises.set(
        found.exercises.map((e) => ({
          ...e,
          completedSets: e.completedSets ?? e.sets,
          actualWeightKg: e.actualWeightKg ?? e.targetWeightKg,
          actualReps: e.actualReps ?? e.reps,
        })),
      );
    }
  }

  ngOnDestroy(): void {
    clearInterval(this.workoutInterval);
    clearInterval(this.restInterval);
  }

  startTimer(): void {
    this.timerState.set('running');
    clearInterval(this.workoutInterval);
    this.workoutInterval = setInterval(() => this.elapsedSeconds.update((s) => s + 1), 1000);
  }

  pauseTimer(): void {
    this.timerState.set('paused');
    clearInterval(this.workoutInterval);
  }

  startRest(seconds: number): void {
    clearInterval(this.restInterval);
    this.restSeconds.set(seconds);
    this.restInterval = setInterval(() => {
      const next = this.restSeconds() - 1;
      if (next <= 0) {
        this.stopRest();
      } else {
        this.restSeconds.set(next);
      }
    }, 1000);
  }

  stopRest(): void {
    clearInterval(this.restInterval);
    this.restSeconds.set(0);
  }

  formatSeconds(total: number): string {
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  async completeWorkout(): Promise<void> {
    const wk = this.workout();
    if (!wk) return;
    this.pauseTimer();
    this.isSaving.set(true);
    try {
      const mins = Math.max(1, Math.round(this.elapsedSeconds() / 60) || wk.durationMinutes);
      await this.workoutService.logWorkoutCompletion(wk, mins, this.editableExercises());
      this.savedBanner.set(true);
    } finally {
      this.isSaving.set(false);
    }
  }
}
