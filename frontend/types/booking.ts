export interface Booking {
  id: number;
  start_time: string;
  end_time?: string;
  duration?: number;
  user_name: string;
  created_at: string;
}

export interface BookingFormData {
  start_time: string;
  user_name: string;
}

export type ViewMode = 'timeline' | 'table';

export interface DateFilter {
  startDate: string;
  endDate: string;
}

export const BOOKING_CONSTANTS = {
  WORK_START_HOUR: 9,
  WORK_END_HOUR: 18,
  TIME_SLOT_WIDTH: 140, // pixels per hour
} as const;

export const TIME_SLOTS = Array.from(
  { length: BOOKING_CONSTANTS.WORK_END_HOUR - BOOKING_CONSTANTS.WORK_START_HOUR + 1 },
  (_, i) => BOOKING_CONSTANTS.WORK_START_HOUR + i
);
