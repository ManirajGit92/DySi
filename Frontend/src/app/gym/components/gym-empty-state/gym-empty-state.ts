import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-gym-empty-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="g-empty">
      <div class="g-empty-icon"><i [class]="icon"></i></div>
      <h4>{{ title }}</h4>
      <p>{{ description }}</p>
      @if (actionLabel) {
        <button type="button" class="g-empty-btn" (click)="actionClick.emit()">
          <i class="fa-solid fa-plus"></i>
          {{ actionLabel }}
        </button>
      }
    </div>
  `,
  styles: [`
    .g-empty {
      display: flex; flex-direction: column; align-items: center; text-align: center;
      padding: 2.25rem 1.25rem; gap: 0.55rem;
      background: #faf8ff; border: 1px dashed #d8b4fe; border-radius: 16px;
    }
    .g-empty-icon {
      width: 50px; height: 50px; border-radius: 14px;
      background: #ede9fe; color: #7c3aed; display: grid; place-items: center; font-size: 1.25rem;
    }
    h4 { margin: 0.25rem 0 0; font-size: 0.98rem; font-weight: 800; color: #1e1b4b; }
    p { margin: 0; font-size: 0.82rem; color: #64748b; max-width: 340px; }
    .g-empty-btn {
      margin-top: 0.45rem; display: inline-flex; align-items: center; gap: 0.45rem;
      padding: 0.55rem 1.1rem; border-radius: 10px; border: none;
      background: linear-gradient(135deg, #7c3aed, #6366f1); color: #fff;
      font-size: 0.82rem; font-weight: 700; cursor: pointer;
    }
  `],
})
export class GymEmptyStateComponent {
  @Input() icon = 'fa-solid fa-dumbbell';
  @Input() title = 'No records yet';
  @Input() description = 'Add your first entry to start tracking your fitness progress.';
  @Input() actionLabel = '';
  @Output() actionClick = new EventEmitter<void>();
}
