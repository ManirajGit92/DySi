import { Injectable, computed, inject } from '@angular/core';

import {
  AttendanceRecord,
  GymPaymentRecord,
  GymSessionBooking,
  SessionBookingType,
} from '../models/attendance.model';
import { GymDataService } from './gym-data.service';

@Injectable({ providedIn: 'root' })
export class GymBookingService {
  private readonly gymData = inject(GymDataService);

  readonly sessionTypes: SessionBookingType[] = [
    'Personal Training',
    'Group Class',
    'Yoga Session',
    'Fitness Assessment',
    'Trainer Appointment',
  ];

  readonly attendance = computed(() => this.gymData.workspace().attendance);
  readonly bookings = computed(() => this.gymData.workspace().bookings);
  readonly payments = computed(() => this.gymData.workspace().payments);

  readonly attendanceStats = computed(() => {
    const records = this.attendance();
    const present = records.filter((r) => r.status === 'Present');
    const tracked = records.filter((r) => r.status !== 'Rest Day');
    const pct = tracked.length > 0 ? Math.round((present.length / tracked.length) * 100) : 0;
    const lastCheckIn = present[0] ?? null;
    return {
      totalVisits: present.length + 42, // historical visits + current month
      monthlyVisits: present.length,
      attendancePct: pct,
      currentStreak: this.gymData.workoutStreakDays(),
      lastCheckIn,
    };
  });

  async checkInToday(activity: string): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const record: AttendanceRecord = {
      id: `att-${Date.now()}`,
      date: today,
      checkInTime: nowTime,
      checkOutTime: 'In Gym',
      durationMinutes: 60,
      activity,
      status: 'Present',
    };
    await this.gymData.mutate((curr) => ({
      ...curr,
      attendance: [record, ...curr.attendance],
      workoutStreakDays: curr.workoutStreakDays + 1,
    }));
  }

  async createBooking(booking: Omit<GymSessionBooking, 'id' | 'status'>): Promise<void> {
    const item: GymSessionBooking = {
      ...booking,
      id: `bk-${Date.now()}`,
      status: 'Confirmed',
    };
    await this.gymData.mutate((curr) => ({
      ...curr,
      bookings: [item, ...curr.bookings],
    }));
  }

  async rescheduleBooking(id: string, date: string, timeSlot: string): Promise<void> {
    await this.gymData.mutate((curr) => ({
      ...curr,
      bookings: curr.bookings.map((b) =>
        b.id === id ? { ...b, date, timeSlot, status: 'Confirmed' } : b,
      ),
    }));
  }

  async cancelBooking(id: string, reason?: string): Promise<void> {
    await this.gymData.mutate((curr) => ({
      ...curr,
      bookings: curr.bookings.map((b) =>
        b.id === id
          ? { ...b, status: 'Cancelled', cancellationReason: reason || 'Cancelled by member' }
          : b,
      ),
    }));
  }

  async markPaymentPaid(id: string): Promise<void> {
    await this.gymData.mutate((curr) => ({
      ...curr,
      payments: curr.payments.map((p) => (p.id === id ? { ...p, status: 'Paid' } : p)),
    }));
  }
}
