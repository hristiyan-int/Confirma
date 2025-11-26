'use client';

import { Edit2, Trash2 } from 'lucide-react';
import { Booking } from '@/types/booking';
import { formatDateTime, formatDuration, getUserInitials, formatTime } from '@/lib/formatting';

interface Props {
  bookings: Booking[];
  onEdit: (booking: Booking) => void;
  onDelete: (id: number) => void;
}

export default function BookingsTable({ bookings, onEdit, onDelete }: Props) {
  return (
    <div className="bg-white/70 backdrop-blur-xl rounded-2xl shadow-lg border border-white/50 flex-1 overflow-hidden">
      <div className="overflow-auto h-full">
        <table className="min-w-full divide-y divide-blue-100/50">
          <thead className="bg-white/50 sticky top-0 z-10">
            <tr>
              <th className="px-3 sm:px-6 py-3 text-left text-xs font-bold text-blue-600/70 uppercase tracking-wider">ID</th>
              <th className="px-3 sm:px-6 py-3 text-left text-xs font-bold text-blue-600/70 uppercase tracking-wider">Клиент</th>
              <th className="hidden md:table-cell px-6 py-3 text-left text-xs font-bold text-blue-600/70 uppercase tracking-wider">Начало</th>
              <th className="hidden md:table-cell px-6 py-3 text-left text-xs font-bold text-blue-600/70 uppercase tracking-wider">Край</th>
              <th className="hidden lg:table-cell px-6 py-3 text-left text-xs font-bold text-blue-600/70 uppercase tracking-wider">Продължителност</th>
              <th className="px-3 sm:px-6 py-3 text-right text-xs font-bold text-blue-600/70 uppercase tracking-wider">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blue-50">
            {bookings.map((booking) => (
              <tr key={booking.id} className="hover:bg-blue-50/50 transition-colors">
                <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-slate-800 font-medium">#{booking.id}</td>
                <td className="px-3 sm:px-6 py-3 sm:py-4">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white text-[10px] sm:text-xs font-semibold flex-shrink-0 shadow-md">
                      {getUserInitials(booking.user_name)}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs sm:text-sm font-medium text-slate-800 block truncate">{booking.user_name}</span>
                      <span className="md:hidden text-[10px] sm:text-xs text-slate-500 block">{formatTime(booking.start_time)}</span>
                    </div>
                  </div>
                </td>
                <td className="hidden md:table-cell px-6 py-4 text-sm text-slate-600">{formatDateTime(booking.start_time)}</td>
                <td className="hidden md:table-cell px-6 py-4 text-sm text-slate-600">
                  {booking.end_time ? formatDateTime(booking.end_time) : '-'}
                </td>
                <td className="hidden lg:table-cell px-6 py-4 text-sm text-slate-500 font-semibold">
                  {formatDuration(booking)}
                </td>
                <td className="px-3 sm:px-6 py-3 sm:py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => onEdit(booking)}
                      className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-white/60 text-slate-600 hover:bg-blue-100 hover:text-blue-600 transition-all shadow-sm"
                      title="Редактирай"
                    >
                      <Edit2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </button>
                    <button
                      onClick={() => onDelete(booking.id)}
                      className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition-all shadow-sm"
                      title="Изтрий"
                    >
                      <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
