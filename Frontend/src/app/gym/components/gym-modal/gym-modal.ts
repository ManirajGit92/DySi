import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-gym-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (open) {
      <div class="g-modal-backdrop" (click)="close.emit()">
        <div class="g-modal-box" [style.max-width]="maxWidth" (click)="$event.stopPropagation()">
          <header class="g-modal-header">
            <div class="g-modal-title-wrap">
              @if (icon) {
                <span class="g-modal-icon"><i [class]="icon"></i></span>
              }
              <div>
                <h3>{{ title }}</h3>
                @if (subtitle) {
                  <p>{{ subtitle }}</p>
                }
              </div>
            </div>
            <button type="button" class="g-modal-close" (click)="close.emit()" aria-label="Close">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </header>
          <div class="g-modal-body">
            <ng-content></ng-content>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .g-modal-backdrop {
      position: fixed; inset: 0; z-index: 1200;
      background: rgba(15, 23, 42, 0.52); backdrop-filter: blur(5px);
      display: grid; place-items: center; padding: 1rem;
    }
    .g-modal-box {
      width: 100%; background: #ffffff; border-radius: 20px;
      border: 1px solid #e7e2f8; box-shadow: 0 24px 60px rgba(30, 27, 75, 0.25);
      overflow: hidden; max-height: 90vh; display: flex; flex-direction: column;
    }
    .g-modal-header {
      background: linear-gradient(135deg, #6d28d9, #7c3aed);
      color: #fff; padding: 1rem 1.3rem;
      display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
    }
    .g-modal-title-wrap { display: flex; align-items: center; gap: 0.7rem; }
    .g-modal-icon {
      width: 34px; height: 34px; border-radius: 10px;
      background: rgba(255, 255, 255, 0.2); display: grid; place-items: center;
    }
    .g-modal-header h3 { margin: 0; font-size: 1rem; font-weight: 800; color: #fff; }
    .g-modal-header p { margin: 0.1rem 0 0; font-size: 0.76rem; color: rgba(255, 255, 255, 0.85); }
    .g-modal-close {
      width: 32px; height: 32px; border-radius: 9px; border: none;
      background: rgba(255, 255, 255, 0.18); color: #fff; cursor: pointer;
      display: grid; place-items: center;
    }
    .g-modal-body { padding: 1.25rem 1.35rem; overflow-y: auto; }
  `],
})
export class GymModalComponent {
  @Input() open = false;
  @Input() title = '';
  @Input() subtitle = '';
  @Input() icon = '';
  @Input() maxWidth = '540px';
  @Output() close = new EventEmitter<void>();
}
