import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';

import { GymDataTableComponent } from '../../components/gym-data-table/gym-data-table';
import { GymModalComponent } from '../../components/gym-modal/gym-modal';
import { GymStatCardComponent } from '../../components/gym-stat-card/gym-stat-card';
import { GymPaymentRecord } from '../../models/attendance.model';
import { GymBookingService } from '../../services/gym-booking.service';
import { GymDataService } from '../../services/gym-data.service';

@Component({
  selector: 'app-gym-payments',
  standalone: true,
  imports: [CommonModule, GymStatCardComponent, GymDataTableComponent, GymModalComponent],
  template: `
    <div class="gpay-page">
      <section class="gpay-kpis">
        <app-gym-stat-card label="Total Paid" [value]="'₹' + (totalPaid() | number)" icon="fa-solid fa-circle-check" tone="mint" trendText="Verified receipts" />
        <app-gym-stat-card label="Pending Dues" [value]="'₹' + (totalPending() | number)" icon="fa-solid fa-clock" tone="amber" [trendText]="totalPending() > 0 ? 'Action needed' : 'All clear'" />
        <app-gym-stat-card label="Active Plan" [value]="gymData.plan().planName" icon="fa-solid fa-crown" tone="purple" [trendText]="'Renews ' + gymData.plan().expiryDate" />
      </section>

      <app-gym-data-table title="Invoices & Payment History">
        <table class="g-table">
          <thead>
            <tr>
              <th>Invoice #</th>
              <th>Date</th>
              <th>Description</th>
              <th>Category</th>
              <th>Method</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (p of bookingService.payments(); track p.id) {
              <tr>
                <td><strong class="gpay-inv">{{ p.invoiceNumber }}</strong></td>
                <td>{{ p.date | date: 'mediumDate' }}</td>
                <td>{{ p.description }}</td>
                <td><span class="g-pill">{{ p.category }}</span></td>
                <td>{{ p.paymentMethod }}</td>
                <td><strong>₹{{ p.amount | number }}</strong></td>
                <td>
                  <span
                    class="g-pill"
                    [class.is-green]="p.status === 'Paid'"
                    [class.is-amber]="p.status === 'Pending'"
                    [class.is-red]="p.status === 'Overdue'"
                  >
                    {{ p.status }}
                  </span>
                </td>
                <td>
                  <div class="gpay-acts">
                    <button type="button" class="g-btn-outline gpay-sm" (click)="selectedInvoice.set(p)">View</button>
                    <button type="button" class="g-btn-outline gpay-sm" (click)="downloadReceipt(p)">Receipt</button>
                    @if (p.status !== 'Paid') {
                      <button type="button" class="g-btn-primary gpay-sm" (click)="payNow(p)">Pay</button>
                    }
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </app-gym-data-table>

      <app-gym-modal
        [open]="!!selectedInvoice()"
        title="Invoice Details"
        [subtitle]="selectedInvoice()?.invoiceNumber || ''"
        icon="fa-regular fa-file-lines"
        (close)="selectedInvoice.set(null)"
      >
        @if (selectedInvoice(); as inv) {
          <div class="gpay-inv-rows">
            <div><span>Member</span><strong>{{ gymData.profile().fullName }} ({{ gymData.profile().memberId }})</strong></div>
            <div><span>Description</span><strong>{{ inv.description }}</strong></div>
            <div><span>Category</span><strong>{{ inv.category }}</strong></div>
            <div><span>Date</span><strong>{{ inv.date | date: 'mediumDate' }}</strong></div>
            <div><span>Payment Method</span><strong>{{ inv.paymentMethod }}</strong></div>
            <div><span>Status</span><span class="g-pill" [class.is-green]="inv.status === 'Paid'">{{ inv.status }}</span></div>
            <div class="is-total"><span>Total Amount</span><strong>₹{{ inv.amount | number }}</strong></div>
          </div>
          <div class="g-modal-actions">
            <button type="button" class="g-btn-outline" (click)="downloadReceipt(inv)">
              <i class="fa-solid fa-download"></i> Download Receipt
            </button>
            <button type="button" class="g-btn-primary" (click)="selectedInvoice.set(null)">Close</button>
          </div>
        }
      </app-gym-modal>
    </div>
  `,
  styleUrl: '../../styles/_gym-shared.scss',
  styles: [`
    .gpay-page { display: flex; flex-direction: column; gap: 1.15rem; }
    .gpay-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.95rem; }
    .gpay-inv { color: #6d28d9; font-family: ui-monospace, monospace; font-size: 0.8rem; }
    .gpay-acts { display: flex; gap: 0.35rem; flex-wrap: wrap; }
    .gpay-sm { padding: 0.32rem 0.62rem; font-size: 0.74rem; }
    .gpay-inv-rows { display: flex; flex-direction: column; gap: 0.55rem; }
    .gpay-inv-rows > div {
      display: flex; justify-content: space-between; align-items: center;
      padding: 0.5rem 0; border-bottom: 1px solid #f1ecfe; font-size: 0.84rem;
      span { color: #64748b; }
    }
    .gpay-inv-rows .is-total {
      border-bottom: none; padding: 0.75rem; border-radius: 11px; background: #f5f3ff;
      strong { font-size: 1.2rem; color: #5b21b6; }
    }
    @media (max-width: 820px) { .gpay-kpis { grid-template-columns: 1fr; } }
  `],
})
export class GymPaymentsComponent {
  readonly bookingService = inject(GymBookingService);
  readonly gymData = inject(GymDataService);

  readonly selectedInvoice = signal<GymPaymentRecord | null>(null);

  readonly totalPaid = computed(() =>
    this.bookingService.payments().filter((p) => p.status === 'Paid').reduce((s, p) => s + p.amount, 0),
  );

  readonly totalPending = computed(() =>
    this.bookingService.payments().filter((p) => p.status !== 'Paid').reduce((s, p) => s + p.amount, 0),
  );

  async payNow(p: GymPaymentRecord): Promise<void> {
    await this.bookingService.markPaymentPaid(p.id);
  }

  downloadReceipt(p: GymPaymentRecord): void {
    const content = [
      `DYSI GYM — OFFICIAL PAYMENT RECEIPT`,
      `Invoice: ${p.invoiceNumber}`,
      `Member: ${this.gymData.profile().fullName} (${this.gymData.profile().memberId})`,
      `Date: ${p.date}`,
      `Description: ${p.description}`,
      `Category: ${p.category}`,
      `Payment Method: ${p.paymentMethod}`,
      `Amount: INR ${p.amount}`,
      `Status: ${p.status}`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${p.invoiceNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
