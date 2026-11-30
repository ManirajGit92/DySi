import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-gym-data-table',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="g-dt-card">
      @if (title || searchable) {
        <div class="g-dt-head">
          @if (title) {
            <h3>{{ title }}</h3>
          }
          @if (searchable) {
            <div class="g-dt-search">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input
                type="text"
                [placeholder]="searchPlaceholder"
                [ngModel]="searchValue"
                (ngModelChange)="searchChange.emit($event)"
              />
            </div>
          }
        </div>
      }
      <div class="g-dt-scroll">
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styles: [`
    .g-dt-card {
      background: #ffffff; border: 1px solid #e7e2f8; border-radius: 18px;
      box-shadow: 0 6px 24px rgba(76, 29, 149, 0.05); overflow: hidden;
    }
    .g-dt-head {
      display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
      padding: 1rem 1.25rem; border-bottom: 1px solid #efeafb; flex-wrap: wrap;
    }
    .g-dt-head h3 { margin: 0; font-size: 0.98rem; font-weight: 800; color: #1e1b4b; }
    .g-dt-search {
      position: relative; width: 250px; max-width: 100%;
    }
    .g-dt-search i {
      position: absolute; left: 0.8rem; top: 50%; transform: translateY(-50%);
      color: #7c3aed; font-size: 0.8rem;
    }
    .g-dt-search input {
      width: 100%; height: 36px; padding: 0 0.85rem 0 2.15rem;
      border-radius: 10px; border: 1px solid #d8cef5; background: #faf8ff;
      font-size: 0.82rem; color: #1e1b4b; outline: none;
    }
    .g-dt-search input:focus { border-color: #7c3aed; background: #fff; }
    .g-dt-scroll { overflow-x: auto; }
  `],
})
export class GymDataTableComponent {
  @Input() title = '';
  @Input() searchable = false;
  @Input() searchPlaceholder = 'Search...';
  @Input() searchValue = '';
  @Output() searchChange = new EventEmitter<string>();
}
