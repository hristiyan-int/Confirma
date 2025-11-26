'use client';

import { Calendar, User, X } from 'lucide-react';
import { Booking, BookingFormData } from '@/types/booking';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  isEditMode: boolean;
  selectedBooking: Booking | null;
  formData: BookingFormData;
  setFormData: (data: BookingFormData) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function BookingModal({
  isOpen,
  onClose,
  isEditMode,
  formData,
  setFormData,
  onSubmit,
}: Props) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 sm:p-4 lg:p-6 z-50 backdrop-blur-md">
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl sm:rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[90vh] flex flex-col border border-white/50">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-blue-500 to-cyan-500 px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-6 text-white flex-shrink-0">
          <div className="flex justify-between items-start gap-3">
            <div className="flex-1 min-w-0">
              <h3 className="text-lg sm:text-xl lg:text-2xl font-bold">
                {isEditMode ? 'Редактиране на резервация' : 'Създаване на нова резервация'}
              </h3>
              <p className="text-white/80 mt-1 sm:mt-2 text-xs sm:text-sm lg:text-base">
                {isEditMode ? 'Обновете детайлите на резервацията по-долу' : 'Попълнете детайлите за да създадете нова резервация'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-white/80 hover:text-white hover:bg-white/20 transition-all p-1.5 sm:p-2 rounded-lg flex-shrink-0"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <form onSubmit={onSubmit} className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 flex-1 overflow-y-auto">
          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-2 sm:mb-3 flex items-center gap-2">
              <User className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-500" />
              Име на клиент
            </label>
            <input
              type="text"
              required
              value={formData.user_name}
              onChange={(e) => setFormData({ ...formData, user_name: e.target.value })}
              className="w-full px-3 sm:px-4 lg:px-5 py-2.5 sm:py-3 lg:py-4 text-sm sm:text-base border-2 border-blue-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-all bg-white/50"
              placeholder="Въведете име на клиент"
            />
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-2 sm:mb-3 flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-500" />
              Дата и час на срещата
            </label>
            <input
              type="datetime-local"
              required
              value={formData.start_time.replace(' ', 'T').slice(0, 16)}
              onChange={(e) => {
                const value = e.target.value.replace('T', ' ') + ':00';
                setFormData({ ...formData, start_time: value });
              }}
              className="w-full px-3 sm:px-4 lg:px-5 py-2.5 sm:py-3 lg:py-4 text-sm sm:text-base border-2 border-blue-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-all bg-white/50"
            />
          </div>

          <div className="flex gap-2 sm:gap-3 lg:gap-4 pt-2 sm:pt-4 lg:pt-6">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3 lg:py-4 text-xs sm:text-sm lg:text-base font-semibold border-2 border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-all"
            >
              Отказ
            </button>
            <button
              type="submit"
              className="flex-1 px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3 lg:py-4 text-xs sm:text-sm lg:text-base font-semibold bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl hover:from-blue-600 hover:to-cyan-600 transition-all shadow-lg shadow-blue-500/30 hover:shadow-xl"
            >
              {isEditMode ? 'Обнови' : 'Създай'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
