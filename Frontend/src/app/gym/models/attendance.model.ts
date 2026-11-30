export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  checkInTime: string;
  checkOutTime: string;
  durationMinutes: number;
  activity: string;
  status: 'Present' | 'Rest Day' | 'Missed';
}

export type SessionBookingType =
  | 'Personal Training'
  | 'Group Class'
  | 'Yoga Session'
  | 'Fitness Assessment'
  | 'Trainer Appointment';

export interface GymSessionBooking {
  id: string;
  type: SessionBookingType;
  title: string;
  date: string; // YYYY-MM-DD
  timeSlot: string;
  trainerName: string;
  location: string;
  status: 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
  cancellationReason?: string;
}

export interface GymPaymentRecord {
  id: string;
  invoiceNumber: string;
  date: string;
  dueDate?: string;
  description: string;
  category: 'Membership Fee' | 'Renewal Payment' | 'Personal Training' | 'Assessment';
  amount: number;
  status: 'Paid' | 'Pending' | 'Overdue';
  paymentMethod: string;
}
