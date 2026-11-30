import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { GymEmptyStateComponent } from '../../components/gym-empty-state/gym-empty-state';
import { GymModalComponent } from '../../components/gym-modal/gym-modal';
import { GoalCategory, GymGoal } from '../../models/goal.model';
import { GymProgressService } from '../../services/gym-progress.service';

@Component({
  selector: 'app-gym-goals',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, GymModalComponent, GymEmptyStateComponent],
  template: `
    <div class="gg-page">
      <div class="g-card gg-top">
        <div class="gg-cats">
          <button type="button" class="gg-cat" [class.is-active]="selectedCat() === 'All'" (click)="selectedCat.set('All')">
            All Goals ({{ progressService.goals().length }})
          </button>
          @for (cat of progressService.goalCategories; track cat) {
            <button type="button" class="gg-cat" [class.is-active]="selectedCat() === cat" (click)="selectedCat.set(cat)">
              {{ cat }}
            </button>
          }
        </div>
        <button type="button" class="g-btn-primary" (click)="openAdd()">
          <i class="fa-solid fa-plus"></i> Add Goal
        </button>
      </div>

      @if (filteredGoals().length) {
        <div class="gg-grid">
          @for (goal of filteredGoals(); track goal.id) {
            <article class="g-card gg-card">
              <div class="gg-head">
                <div>
                  <span class="g-pill">{{ goal.category }}</span>
                  <h3>{{ goal.name }}</h3>
                </div>
                <span
                  class="g-pill"
                  [class.is-green]="goal.status === 'Completed'"
                  [class.is-amber]="goal.status === 'Behind'"
                  [class.is-gray]="goal.status === 'Paused'"
                >
                  {{ goal.status }}
                </span>
              </div>

              <div class="gg-metrics">
                <div><span>Start</span><strong>{{ goal.startValue }} {{ goal.unit }}</strong></div>
                <div><span>Current</span><strong>{{ goal.currentValue }} {{ goal.unit }}</strong></div>
                <div><span>Target</span><strong>{{ goal.targetValue }} {{ goal.unit }}</strong></div>
              </div>

              <div class="gg-prog">
                <div class="gg-prog-head">
                  <span>Progress</span>
                  <strong>{{ progressService.computeGoalPercent(goal) }}%</strong>
                </div>
                <div class="g-progress-track">
                  <div
                    class="g-progress-fill"
                    [class.is-green]="goal.status === 'Completed'"
                    [style.width.%]="progressService.computeGoalPercent(goal)"
                  ></div>
                </div>
              </div>

              <div class="gg-dates">
                <span><i class="fa-regular fa-calendar"></i> {{ goal.startDate | date: 'mediumDate' }} → {{ goal.targetDate | date: 'mediumDate' }}</span>
              </div>

              <div class="gg-actions">
                @if (goal.status !== 'Completed') {
                  <button type="button" class="g-btn-outline" (click)="markCompleted(goal)">
                    <i class="fa-solid fa-check"></i> Complete
                  </button>
                }
                <button type="button" class="g-btn-outline" (click)="openEdit(goal)">
                  <i class="fa-regular fa-pen-to-square"></i> Edit
                </button>
                <button type="button" class="g-btn-danger" (click)="deleteGoal(goal)">
                  <i class="fa-regular fa-trash-can"></i>
                </button>
              </div>
            </article>
          }
        </div>
      } @else {
        <app-gym-empty-state
          icon="fa-solid fa-bullseye"
          title="No goals in this category"
          description="Create a clear target to track your fitness milestones."
          actionLabel="Add Goal"
          (actionClick)="openAdd()"
        />
      }

      <app-gym-modal
        [open]="showModal()"
        [title]="editingId() ? 'Edit Fitness Goal' : 'Create Fitness Goal'"
        subtitle="Define measurable targets and target dates"
        icon="fa-solid fa-bullseye"
        (close)="showModal.set(false)"
      >
        <form [formGroup]="form" (ngSubmit)="saveGoal()">
          <div class="g-form-grid">
            <div class="g-field g-full">
              <label>Goal Name</label>
              <input type="text" formControlName="name" placeholder="e.g. Reach 15% Body Fat" />
            </div>
            <div class="g-field">
              <label>Category</label>
              <select formControlName="category">
                @for (cat of progressService.goalCategories; track cat) {
                  <option [value]="cat">{{ cat }}</option>
                }
              </select>
            </div>
            <div class="g-field">
              <label>Unit</label>
              <input type="text" formControlName="unit" placeholder="kg, %, steps, reps" />
            </div>
            <div class="g-field">
              <label>Starting Value</label>
              <input type="number" step="0.1" formControlName="startValue" />
            </div>
            <div class="g-field">
              <label>Current Value</label>
              <input type="number" step="0.1" formControlName="currentValue" />
            </div>
            <div class="g-field">
              <label>Target Value</label>
              <input type="number" step="0.1" formControlName="targetValue" />
            </div>
            <div class="g-field">
              <label>Direction</label>
              <select formControlName="direction">
                <option value="decrease">Decrease (e.g. Weight/Fat Loss)</option>
                <option value="increase">Increase (e.g. Muscle/Strength)</option>
              </select>
            </div>
            <div class="g-field">
              <label>Start Date</label>
              <input type="date" formControlName="startDate" />
            </div>
            <div class="g-field">
              <label>Target Date</label>
              <input type="date" formControlName="targetDate" />
            </div>
          </div>
          <div class="g-modal-actions">
            <button type="button" class="g-btn-outline" (click)="showModal.set(false)">Cancel</button>
            <button type="submit" class="g-btn-primary">{{ editingId() ? 'Update Goal' : 'Save Goal' }}</button>
          </div>
        </form>
      </app-gym-modal>
    </div>
  `,
  styleUrl: '../../styles/_gym-shared.scss',
  styles: [`
    .gg-page { display: flex; flex-direction: column; gap: 1.15rem; }
    .gg-top { display: flex; justify-content: space-between; align-items: center; gap: 0.9rem; flex-wrap: wrap; }
    .gg-cats { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .gg-cat {
      padding: 0.4rem 0.8rem; border-radius: 999px; border: 1px solid #e4ddf9;
      background: #faf8ff; color: #475569; font-size: 0.76rem; font-weight: 700; cursor: pointer;
    }
    .gg-cat.is-active { background: linear-gradient(135deg, #7c3aed, #6366f1); color: #fff; border-color: transparent; }

    .gg-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem; }
    .gg-card { display: flex; flex-direction: column; gap: 0.85rem; }
    .gg-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem; }
    .gg-head h3 { margin: 0.35rem 0 0; font-size: 1.05rem; color: #1e1b4b; }
    .gg-metrics {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem;
      padding: 0.65rem; border-radius: 12px; background: #faf8ff; border: 1px solid #efeafb;
    }
    .gg-metrics span { display: block; font-size: 0.72rem; color: #64748b; font-weight: 600; }
    .gg-metrics strong { font-size: 0.92rem; color: #1e1b4b; }
    .gg-prog-head { display: flex; justify-content: space-between; font-size: 0.78rem; margin-bottom: 0.35rem; color: #475569; strong { color: #6d28d9; } }
    .gg-dates { font-size: 0.76rem; color: #64748b; i { color: #7c3aed; margin-right: 4px; } }
    .gg-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-top: auto; }

    @media (max-width: 820px) { .gg-grid { grid-template-columns: 1fr; } }
  `],
})
export class GymGoalsComponent {
  readonly progressService = inject(GymProgressService);
  private readonly fb = inject(FormBuilder);

  readonly selectedCat = signal<string>('All');
  readonly showModal = signal(false);
  readonly editingId = signal<string | null>(null);

  readonly filteredGoals = computed(() => {
    const cat = this.selectedCat();
    return this.progressService.goals().filter((g) => cat === 'All' || g.category === cat);
  });

  readonly form = this.fb.group({
    name: ['', Validators.required],
    category: ['Weight Loss' as GoalCategory, Validators.required],
    unit: ['kg', Validators.required],
    startValue: [68, Validators.required],
    currentValue: [65, Validators.required],
    targetValue: [63, Validators.required],
    direction: ['decrease' as 'decrease' | 'increase', Validators.required],
    startDate: [new Date().toISOString().split('T')[0], Validators.required],
    targetDate: ['2027-02-01', Validators.required],
  });

  openAdd(): void {
    this.editingId.set(null);
    this.form.reset({
      name: '',
      category: 'Weight Loss',
      unit: 'kg',
      startValue: 68,
      currentValue: 65,
      targetValue: 63,
      direction: 'decrease',
      startDate: new Date().toISOString().split('T')[0],
      targetDate: '2027-02-01',
    });
    this.showModal.set(true);
  }

  openEdit(goal: GymGoal): void {
    this.editingId.set(goal.id);
    this.form.patchValue(goal);
    this.showModal.set(true);
  }

  async saveGoal(): Promise<void> {
    if (this.form.invalid) return;
    const v = this.form.value;
    const payload = {
      name: v.name || 'Fitness Goal',
      category: (v.category as GoalCategory) || 'Weight Loss',
      unit: v.unit || 'kg',
      startValue: Number(v.startValue) || 0,
      currentValue: Number(v.currentValue) || 0,
      targetValue: Number(v.targetValue) || 0,
      direction: (v.direction as 'decrease' | 'increase') || 'decrease',
      startDate: v.startDate || new Date().toISOString().split('T')[0],
      targetDate: v.targetDate || '2027-02-01',
      status: 'In Progress' as const,
    };
    const id = this.editingId();
    if (id) {
      await this.progressService.updateGoal({ ...payload, id });
    } else {
      await this.progressService.addGoal(payload);
    }
    this.showModal.set(false);
  }

  async markCompleted(goal: GymGoal): Promise<void> {
    await this.progressService.updateGoal({ ...goal, currentValue: goal.targetValue, status: 'Completed' });
  }

  async deleteGoal(goal: GymGoal): Promise<void> {
    if (!confirm(`Delete goal "${goal.name}"?`)) return;
    await this.progressService.deleteGoal(goal.id);
  }
}
