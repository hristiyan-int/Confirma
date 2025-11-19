'use client';

import { useState, useEffect } from 'react';
import { Menu as MenuIcon } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday, isSameDay } from 'date-fns';
import { bg } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { BookingSidebar } from './BookingSidebar';

interface MenuCardProps {
  currentDate: Date;
  onDateChange: (date: Date) => void;
}

export function MenuCard({ currentDate, onDateChange }: MenuCardProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const router = useRouter();

  // Get all days in the current month
  const monthStart = startOfMonth(calendarMonth);
  const monthEnd = endOfMonth(calendarMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Get the day of week for the first day (0 = Sunday, 1 = Monday, etc.)
  const firstDayOfWeek = monthStart.getDay();
  // Convert to Monday-based (0 = Monday, 6 = Sunday)
  const firstDayOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;

  const handlePrevMonth = () => {
    const newMonth = new Date(calendarMonth);
    newMonth.setMonth(newMonth.getMonth() - 1);
    setCalendarMonth(newMonth);
  };

  const handleNextMonth = () => {
    const newMonth = new Date(calendarMonth);
    newMonth.setMonth(newMonth.getMonth() + 1);
    setCalendarMonth(newMonth);
  };

  const handleDateSelect = (date: Date) => {
    onDateChange(date);
    setIsMenuOpen(false);
  };

  const handleTodayClick = () => {
    const today = new Date();
    setCalendarMonth(today); // Reset calendar to current month
    onDateChange(today);
    setIsMenuOpen(false);
  };

  const handleAdminClick = () => {
    router.push('/admin');
  };

  const handleClose = () => {
    setIsMenuOpen(false);
  };

  // Set calendar month to the selected date's month when sidebar opens
  useEffect(() => {
    if (isMenuOpen) {
      setCalendarMonth(currentDate);
    }
  }, [isMenuOpen, currentDate]);

  return (
    <>
      {/* Menu Card */}
      <div
        onClick={() => setIsMenuOpen(true)}
        className="
          cursor-pointer
          rounded-[18px] p-4 sm:p-5
          transition-all duration-300 ease-out
          flex flex-col items-center justify-center
          w-full h-full
          animate-scale-in
          bg-white/60 backdrop-blur-xl
          border border-white/40
          shadow-[0_4px_20px_rgba(0,0,0,0.04)]
          active:scale-[0.98]
          hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)]
        "
        style={{
          animationDelay: '285ms',
          aspectRatio: '1'
        }}
      >
        {/* Content */}
        <div className="text-center w-full flex flex-col items-center justify-center h-full gap-2 text-slate-700">
          {/* Hamburger Icon */}
          <div className="flex justify-center">
            <MenuIcon className="w-9 h-9 sm:w-10 sm:h-10 text-slate-600" strokeWidth={2} />
          </div>
          <span className="text-[0.7rem] uppercase tracking-wider font-medium text-slate-500/70">Меню</span>
        </div>
      </div>

      {/* Menu Sidebar */}
      <BookingSidebar
        isOpen={isMenuOpen}
        currentDate={currentDate}
        onClose={handleClose}
        mode="menu"
        menuContent={
          <>

                  {/* Title */}
                  <div className="text-2xl font-semibold text-slate-800">
                    Избери дата
                  </div>

                  {/* Month Navigation */}
                  <div className="w-full max-w-[280px] space-y-6">
                    <div className="flex items-center justify-between px-2">
                      <button
                        onClick={handlePrevMonth}
                        className="p-2 hover:bg-slate-200/30 rounded-full transition-all"
                      >
                        <ChevronLeft className="h-5 w-5 text-slate-700" />
                      </button>
                      <h3 className="text-base font-semibold text-slate-800 capitalize">
                        {format(calendarMonth, 'MMMM yyyy', { locale: bg })}
                      </h3>
                      <button
                        onClick={handleNextMonth}
                        className="p-2 hover:bg-slate-200/30 rounded-full transition-all"
                      >
                        <ChevronRight className="h-5 w-5 text-slate-700" />
                      </button>
                    </div>

                    {/* Calendar */}
                    <div className="space-y-3">
                      {/* Day Labels */}
                      <div className="grid grid-cols-7 gap-1">
                        {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map((day) => (
                          <div key={day} className="text-center text-[10px] font-medium text-slate-400 uppercase">
                            {day}
                          </div>
                        ))}
                      </div>

                      {/* Calendar Grid */}
                      <div className="grid grid-cols-7 gap-1">
                        {/* Empty cells */}
                        {Array.from({ length: firstDayOffset }).map((_, index) => (
                          <div key={`empty-${index}`} className="aspect-square" />
                        ))}

                        {/* Days */}
                        {daysInMonth.map((day) => {
                          const isSelected = isSameDay(day, currentDate);
                          const isTodayDate = isToday(day);
                          const isPast = day < new Date() && !isTodayDate;

                          return (
                            <button
                              key={day.toISOString()}
                              onClick={() => handleDateSelect(day)}
                              disabled={isPast}
                              className={`
                                aspect-square rounded-lg p-0 flex items-center justify-center
                                text-xs font-medium transition-all
                                ${isSelected
                                  ? 'bg-[#5B9FED] text-white scale-105'
                                  : isTodayDate
                                  ? 'bg-white text-slate-800 ring-1 ring-[#5B9FED]'
                                  : isPast
                                  ? 'text-slate-300 cursor-not-allowed'
                                  : 'text-slate-700 hover:bg-white/50'
                                }
                              `}
                            >
                              {format(day, 'd')}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Buttons */}
                  <div className="w-full max-w-[200px] space-y-4">
                    <button
                      onClick={handleTodayClick}
                      className="w-full py-4 bg-[#5B9FED] text-white rounded-full font-medium hover:bg-[#4A8FDC] transition-all shadow-sm"
                    >
                      Днес
                    </button>
                    <button
                      onClick={handleAdminClick}
                      className="w-full py-4 rounded-full font-medium bg-slate-300/70 text-slate-700 hover:bg-slate-300/90 transition-all"
                    >
                      Админ панел
                    </button>
                  </div>
          </>
        }
      />
    </>
  );
}
