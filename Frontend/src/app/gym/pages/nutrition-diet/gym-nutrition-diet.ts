import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';

import { GymModalComponent } from '../../components/gym-modal/gym-modal';
import { FoodEntry, MealCategory } from '../../models/nutrition.model';
import { GymDataService } from '../../services/gym-data.service';
import { GymNutritionService } from '../../services/gym-nutrition.service';

@Component({
  selector: 'app-gym-nutrition-diet',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, GymModalComponent],
  template: `
    <div class="gn-page">
      <!-- Daily Nutrition Summary -->
      <section class="gn-summary-grid">
        <div class="g-card gn-cal-card">
          <div class="g-card-head">
            <h3><i class="fa-solid fa-fire"></i> Daily Calorie Target</h3>
            <span class="g-pill">{{ totals().caloriesPct }}%</span>
          </div>
          <div class="gn-big-num">
            <strong>{{ totals().calories | number }}</strong>
            <span> / {{ targets().calories | number }} kcal</span>
          </div>
          <div class="g-progress-track">
            <div class="g-progress-fill" [style.width.%]="totals().caloriesPct"></div>
          </div>
          <small class="gn-rem">{{ Math.max(0, targets().calories - totals().calories) }} kcal remaining today</small>
        </div>

        <div class="g-card gn-macros-card">
          <div class="gn-macro-row">
            <span>Protein</span>
            <strong>{{ totals().protein }}g / {{ targets().protein }}g</strong>
            <div class="g-progress-track"><div class="g-progress-fill" [style.width.%]="totals().proteinPct"></div></div>
          </div>
          <div class="gn-macro-row">
            <span>Carbohydrates</span>
            <strong>{{ totals().carbs }}g / {{ targets().carbs }}g</strong>
            <div class="g-progress-track"><div class="g-progress-fill is-blue" [style.width.%]="totals().carbsPct"></div></div>
          </div>
          <div class="gn-macro-row">
            <span>Healthy Fats</span>
            <strong>{{ totals().fat }}g / {{ targets().fat }}g</strong>
            <div class="g-progress-track"><div class="g-progress-fill is-green" [style.width.%]="totals().fatPct"></div></div>
          </div>
          <div class="gn-macro-row">
            <span>Dietary Fiber</span>
            <strong>{{ totals().fiber }}g / {{ targets().fiber }}g</strong>
            <div class="g-progress-track"><div class="g-progress-fill is-green" [style.width.%]="Math.min(100, (totals().fiber / targets().fiber) * 100)"></div></div>
          </div>
        </div>

        <div class="g-card gn-water-card">
          <div class="g-card-head">
            <h3><i class="fa-solid fa-droplet"></i> Water Intake</h3>
            <span class="g-pill is-blue">{{ totals().waterPct }}%</span>
          </div>
          <strong class="gn-water-val">{{ totals().waterLiters }} L <span>/ {{ targets().waterLiters }} L</span></strong>
          <div class="g-progress-track">
            <div class="g-progress-fill is-blue" [style.width.%]="totals().waterPct"></div>
          </div>
          <div class="gn-water-btns">
            <button type="button" class="g-btn-outline" (click)="nutritionService.addWater(-0.25)">-250 ml</button>
            <button type="button" class="g-btn-primary" (click)="nutritionService.addWater(0.25)">+250 ml</button>
          </div>
        </div>
      </section>

      <!-- Toolbar -->
      <div class="g-card gn-toolbar">
        <div class="gn-search">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input type="text" [(ngModel)]="searchTerm" placeholder="Search food entries..." />
        </div>
        <button type="button" class="g-btn-primary" (click)="openAddModal()">
          <i class="fa-solid fa-plus"></i> Add Food
        </button>
      </div>

      <!-- Meal Sections -->
      <div class="gn-meals-grid">
        @for (meal of nutritionService.mealCategories; track meal) {
          <section class="g-card gn-meal-card">
            <div class="g-card-head">
              <h3><i class="fa-solid fa-utensils"></i> {{ meal }}</h3>
              <button type="button" class="g-link-btn" (click)="openAddModal(meal)">
                <i class="fa-solid fa-plus"></i> Add
              </button>
            </div>

            @if (entriesByMeal(meal).length) {
              <div class="gn-food-list">
                @for (item of entriesByMeal(meal); track item.id) {
                  <div class="gn-food-row">
                    <div>
                      <strong>{{ item.name }}</strong>
                      <span>{{ item.quantity }} × {{ item.servingSize }} · P {{ item.protein }}g · C {{ item.carbs }}g · F {{ item.fat }}g</span>
                    </div>
                    <div class="gn-food-right">
                      <span class="g-pill">{{ item.calories }} kcal</span>
                      <button type="button" class="gn-icon-btn" (click)="openEditModal(item)" title="Edit">
                        <i class="fa-regular fa-pen-to-square"></i>
                      </button>
                      <button type="button" class="gn-icon-btn is-del" (click)="deleteFood(item)" title="Delete">
                        <i class="fa-regular fa-trash-can"></i>
                      </button>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <p class="gn-empty">No food logged for {{ meal }} yet.</p>
            }
          </section>
        }
      </div>

      <!-- Add / Edit Food Modal -->
      <app-gym-modal
        [open]="showModal()"
        [title]="editingId() ? 'Edit Food Entry' : 'Add Food Entry'"
        subtitle="Track calories and macronutrients"
        icon="fa-solid fa-utensils"
        (close)="showModal.set(false)"
      >
        <form [formGroup]="foodForm" (ngSubmit)="saveFood()">
          <div class="g-form-grid">
            <div class="g-field">
              <label>Meal Category</label>
              <select formControlName="meal">
                @for (m of nutritionService.mealCategories; track m) {
                  <option [value]="m">{{ m }}</option>
                }
              </select>
            </div>
            <div class="g-field">
              <label>Serving Size</label>
              <input type="text" formControlName="servingSize" placeholder="e.g. 1 bowl (250g)" />
            </div>
            <div class="g-field g-full">
              <label>Food Name</label>
              <input type="text" formControlName="name" placeholder="e.g. Grilled Chicken Salad" />
            </div>
            <div class="g-field">
              <label>Quantity</label>
              <input type="number" step="0.5" min="0.5" formControlName="quantity" />
            </div>
            <div class="g-field">
              <label>Calories (kcal)</label>
              <input type="number" formControlName="calories" />
            </div>
            <div class="g-field">
              <label>Protein (g)</label>
              <input type="number" formControlName="protein" />
            </div>
            <div class="g-field">
              <label>Carbs (g)</label>
              <input type="number" formControlName="carbs" />
            </div>
            <div class="g-field">
              <label>Fat (g)</label>
              <input type="number" formControlName="fat" />
            </div>
            <div class="g-field">
              <label>Fiber (g)</label>
              <input type="number" formControlName="fiber" />
            </div>
          </div>
          <div class="g-modal-actions">
            <button type="button" class="g-btn-outline" (click)="showModal.set(false)">Cancel</button>
            <button type="submit" class="g-btn-primary">{{ editingId() ? 'Update Food' : 'Add Food' }}</button>
          </div>
        </form>
      </app-gym-modal>
    </div>
  `,
  styleUrl: '../../styles/_gym-shared.scss',
  styles: [`
    .gn-page { display: flex; flex-direction: column; gap: 1.15rem; }
    .gn-summary-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.1rem; }
    .gn-big-num { margin-bottom: 0.6rem; strong { font-size: 1.8rem; color: #1e1b4b; } span { color: #64748b; font-weight: 700; } }
    .gn-rem { display: block; margin-top: 0.5rem; font-size: 0.76rem; color: #6d28d9; font-weight: 700; }
    .gn-macros-card { display: flex; flex-direction: column; gap: 0.6rem; justify-content: center; }
    .gn-macro-row { display: grid; grid-template-columns: 1fr auto; gap: 0.3rem; font-size: 0.78rem; }
    .gn-macro-row span { color: #64748b; font-weight: 700; }
    .gn-macro-row strong { color: #1e1b4b; }
    .gn-macro-row .g-progress-track { grid-column: 1 / -1; height: 7px; }
    .gn-water-val { font-size: 1.65rem; color: #1e1b4b; display: block; margin-bottom: 0.55rem; span { font-size: 0.9rem; color: #64748b; } }
    .gn-water-btns { display: flex; gap: 0.55rem; margin-top: 0.8rem; }

    .gn-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
    .gn-search { position: relative; width: 320px; max-width: 100%; }
    .gn-search i { position: absolute; left: 0.85rem; top: 50%; transform: translateY(-50%); color: #7c3aed; font-size: 0.82rem; }
    .gn-search input { width: 100%; height: 38px; padding: 0 0.9rem 0 2.25rem; border-radius: 10px; border: 1px solid #d8cef5; outline: none; font-size: 0.83rem; }

    .gn-meals-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem; }
    .gn-food-list { display: flex; flex-direction: column; gap: 0.55rem; }
    .gn-food-row {
      display: flex; justify-content: space-between; align-items: center; gap: 0.75rem;
      padding: 0.65rem 0.75rem; border-radius: 12px; background: #faf8ff; border: 1px solid #efeafb;
    }
    .gn-food-row strong { display: block; font-size: 0.85rem; color: #1e1b4b; }
    .gn-food-row span { font-size: 0.74rem; color: #64748b; }
    .gn-food-right { display: flex; align-items: center; gap: 0.4rem; flex-shrink: 0; }
    .gn-icon-btn {
      width: 30px; height: 30px; border-radius: 8px; border: 1px solid #e4ddf9;
      background: #fff; color: #6d28d9; cursor: pointer; display: grid; place-items: center;
    }
    .gn-icon-btn.is-del { color: #dc2626; }
    .gn-empty { margin: 0; font-size: 0.8rem; color: #94a3b8; font-style: italic; }

    @media (max-width: 980px) {
      .gn-summary-grid, .gn-meals-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class GymNutritionDietComponent {
  readonly Math = Math;
  readonly nutritionService = inject(GymNutritionService);
  private readonly gymData = inject(GymDataService);
  private readonly fb = inject(FormBuilder);

  readonly totals = this.nutritionService.dailyTotals;
  readonly targets = this.nutritionService.targets;
  readonly showModal = signal(false);
  readonly editingId = signal<string | null>(null);
  searchTerm = '';

  readonly foodForm = this.fb.group({
    meal: ['Breakfast' as MealCategory, Validators.required],
    name: ['', Validators.required],
    quantity: [1, [Validators.required, Validators.min(0.5)]],
    servingSize: ['1 serving', Validators.required],
    calories: [350, [Validators.required, Validators.min(0)]],
    protein: [25, [Validators.required, Validators.min(0)]],
    carbs: [40, [Validators.required, Validators.min(0)]],
    fat: [10, [Validators.required, Validators.min(0)]],
    fiber: [5, [Validators.required, Validators.min(0)]],
  });

  entriesByMeal(meal: MealCategory): FoodEntry[] {
    const q = this.searchTerm.toLowerCase().trim();
    return this.nutritionService
      .todayEntries()
      .filter((e) => e.meal === meal && (!q || e.name.toLowerCase().includes(q)));
  }

  openAddModal(meal: MealCategory = 'Breakfast'): void {
    this.editingId.set(null);
    this.foodForm.reset({
      meal,
      name: '',
      quantity: 1,
      servingSize: '1 serving',
      calories: 350,
      protein: 25,
      carbs: 40,
      fat: 10,
      fiber: 5,
    });
    this.showModal.set(true);
  }

  openEditModal(item: FoodEntry): void {
    this.editingId.set(item.id);
    this.foodForm.patchValue(item);
    this.showModal.set(true);
  }

  async saveFood(): Promise<void> {
    if (this.foodForm.invalid) return;
    const v = this.foodForm.value;
    const payload = {
      date: this.gymData.selectedDate(),
      meal: (v.meal as MealCategory) || 'Breakfast',
      name: v.name || 'Food',
      quantity: Number(v.quantity) || 1,
      servingSize: v.servingSize || '1 serving',
      calories: Number(v.calories) || 0,
      protein: Number(v.protein) || 0,
      carbs: Number(v.carbs) || 0,
      fat: Number(v.fat) || 0,
      fiber: Number(v.fiber) || 0,
    };

    const id = this.editingId();
    if (id) {
      await this.nutritionService.updateFoodEntry({ ...payload, id });
    } else {
      await this.nutritionService.addFoodEntry(payload);
    }
    this.showModal.set(false);
  }

  async deleteFood(item: FoodEntry): Promise<void> {
    if (!confirm(`Delete "${item.name}" from ${item.meal}?`)) return;
    await this.nutritionService.deleteFoodEntry(item.id);
  }
}
