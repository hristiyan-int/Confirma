export type SlotStatus = 'available' | 'reserved' | 'blocked';

export interface TimeSlot {
  hour: number;
  time: string; // "09:00"
  status: SlotStatus;
  bookingId?: number;
  userName?: string;
  inviteeEmails?: string[];
  datetime?: string; // Full datetime for booking
}

export interface Booking {
  id: number;
  start_time: string;
  end_time?: string;
  duration?: number;
  user_name: string;
  created_at: string;
}

export interface BlockedSlot {
  id: number;
  date: string;
  start_time: string;
  end_time: string;
  reason: string;
}

export interface DailyAvailability {
  date: string;
  slots: TimeSlot[];
}

export interface BookingFormData {
  start_time: string;
  end_time: string;
  user_name: string;
  invitee_emails?: string[];
}

export interface InvitationResult {
  sent: number;
  failed: number;
}

export interface LoginData {
  username: string;
  password: string;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}
