import { format, parseISO } from 'date-fns';
import { bg } from 'date-fns/locale';
import { Booking, BOOKING_CONSTANTS } from '@/types/booking';

export const formatDateTime = (dateTimeString: string): string => {
  try {
    return format(parseISO(dateTimeString), 'dd MMM yyyy, HH:mm', { locale: bg });
  } catch {
    return dateTimeString;
  }
};

export const formatTime = (dateTimeString: string): string => {
  try {
    return format(parseISO(dateTimeString), 'HH:mm');
  } catch {
    return '';
  }
};

export const getUserInitials = (name: string): string => {
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

export const calculateDuration = (booking: Booking): number => {
  if (booking.end_time) {
    const startTime = parseISO(booking.start_time);
    const endTime = parseISO(booking.end_time);
    return Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60));
  }
  return booking.duration || 30;
};

export const formatDuration = (booking: Booking): string => {
  const minutes = calculateDuration(booking);
  if (minutes < 60) {
    return `${minutes} мин`;
  } else if (minutes === 60) {
    return '1 час';
  } else if (minutes % 60 === 0) {
    return `${minutes / 60} часа`;
  } else {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}ч ${mins}м`;
  }
};

export const getBookingPosition = (booking: Booking) => {
  const startTime = parseISO(booking.start_time);
  const hour = startTime.getHours();
  const minute = startTime.getMinutes();

  const hoursFromStart = hour - BOOKING_CONSTANTS.WORK_START_HOUR;
  const fractionalHour = minute / 60;
  const totalHoursFromStart = hoursFromStart + fractionalHour;

  const leftPx = totalHoursFromStart * BOOKING_CONSTANTS.TIME_SLOT_WIDTH;

  let duration = 30;
  if (booking.end_time) {
    const endTime = parseISO(booking.end_time);
    duration = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60));
  } else if (booking.duration) {
    duration = booking.duration;
  }

  const durationInHours = duration / 60;
  const widthPx = durationInHours * BOOKING_CONSTANTS.TIME_SLOT_WIDTH;

  return {
    left: `${Math.max(0, leftPx)}px`,
    width: `${Math.max(40, widthPx)}px`,
    minutesFromStart: hoursFromStart * 60 + minute,
    duration
  };
};

export const getBookingVerticalPosition = (
  bookings: Booking[],
  currentIndex: number,
  getPositionFn: (booking: Booking) => ReturnType<typeof getBookingPosition>
) => {
  const currentBooking = bookings[currentIndex];
  const currentPos = getPositionFn(currentBooking);

  let lane = 0;
  const lanes: Array<{ end: number }> = [];

  for (let i = 0; i < currentIndex; i++) {
    const otherBooking = bookings[i];
    const otherPos = getPositionFn(otherBooking);

    const currentStart = currentPos.minutesFromStart;
    const currentEnd = currentPos.minutesFromStart + currentPos.duration;
    const otherStart = otherPos.minutesFromStart;
    const otherEnd = otherPos.minutesFromStart + otherPos.duration;

    const overlaps = currentStart < otherEnd && currentEnd > otherStart;

    if (overlaps) {
      let foundLane = false;
      for (let l = 0; l < lanes.length; l++) {
        if (lanes[l].end <= currentStart) {
          lane = l;
          lanes[l].end = currentEnd;
          foundLane = true;
          break;
        }
      }
      if (!foundLane) {
        lane = lanes.length;
        lanes.push({ end: currentEnd });
      }
    }
  }

  if (lane === 0 && lanes.length === 0) {
    lanes.push({ end: currentPos.minutesFromStart + currentPos.duration });
  }

  const totalLanes = Math.max(lanes.length, 1);
  const heightPercent = (1 / totalLanes) * 100;
  const topPercent = (lane / totalLanes) * 100;

  return {
    top: `${topPercent}%`,
    height: `${heightPercent}%`,
    lane,
    totalLanes
  };
};

export const getBookingColor = (index: number): string => {
  const colors = [
    'bg-gradient-to-br from-blue-200/90 to-blue-300/90 text-blue-900 border-blue-400/60 hover:from-blue-300 hover:to-blue-400 backdrop-blur-sm',
    'bg-gradient-to-br from-purple-200/90 to-purple-300/90 text-purple-900 border-purple-400/60 hover:from-purple-300 hover:to-purple-400 backdrop-blur-sm',
    'bg-gradient-to-br from-cyan-200/90 to-cyan-300/90 text-cyan-900 border-cyan-400/60 hover:from-cyan-300 hover:to-cyan-400 backdrop-blur-sm',
    'bg-gradient-to-br from-teal-200/90 to-teal-300/90 text-teal-900 border-teal-400/60 hover:from-teal-300 hover:to-teal-400 backdrop-blur-sm',
    'bg-gradient-to-br from-emerald-200/90 to-emerald-300/90 text-emerald-900 border-emerald-400/60 hover:from-emerald-300 hover:to-emerald-400 backdrop-blur-sm',
    'bg-gradient-to-br from-rose-200/90 to-rose-300/90 text-rose-900 border-rose-400/60 hover:from-rose-300 hover:to-rose-400 backdrop-blur-sm',
  ];
  return colors[index % colors.length];
};
