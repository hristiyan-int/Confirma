'use client';

import { useState, Fragment, useEffect } from 'react';
import { Menu as MenuIcon, Shield } from 'lucide-react';
import { format, addDays, subDays, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isSameDay } from 'date-fns';
import { bg } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface MenuCardProps {
  currentDate: Date;
  onDateChange: (date: Date) => void;
}

export function MenuCard({ currentDate, onDateChange }: MenuCardProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [shouldAnimate, setShouldAnimate] = useState(false);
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

  // Handle mount/unmount with animation
  useEffect(() => {
    if (isMenuOpen) {
      // Mount the component
      setShouldRender(true);
      // Use a small timeout to ensure the browser has painted the initial state
      const timer = setTimeout(() => {
        setShouldAnimate(true);
      }, 50);
      return () => clearTimeout(timer);
    } else {
      // Start exit animation
      setShouldAnimate(false);
      // Unmount after animation completes (900ms animation + 100ms buffer)
      const timer = setTimeout(() => {
        setShouldRender(false);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isMenuOpen]);

  return (
    <>
      {/* Menu Card */}
      <div
        onClick={() => setIsMenuOpen(true)}
        className="
          bg-gradient-to-br from-slate-200 to-slate-300
          text-slate-800
          cursor-pointer
          shadow-xl shadow-slate-400/40
          rounded-lg sm:rounded-xl md:rounded-2xl p-2 sm:p-2.5 md:p-3
          transition-all duration-200 ease-out
          flex flex-col items-center justify-center
          w-full h-full
          animate-scale-in
          backdrop-blur-sm
          border border-slate-300/50
          active:scale-95
          hover:scale-[1.02]
          relative
          overflow-hidden
        "
        style={{
          animationDelay: '285ms',
          aspectRatio: '1'
        }}
      >
        {/* Subtle gradient overlay for depth */}
        <div className="absolute inset-0 rounded-lg sm:rounded-xl md:rounded-2xl lg:rounded-3xl bg-gradient-to-t from-black/5 to-transparent" />

        {/* Content */}
        <div className="text-center w-full relative z-10 flex items-center justify-center h-full">
          {/* Hamburger Icon */}
          <div className="flex justify-center">
            <MenuIcon className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 drop-shadow-sm text-slate-700" strokeWidth={2.5} />
          </div>
        </div>
      </div>

      {/* Menu Sidebar */}
      {shouldRender && (
        <>
          {/* Backdrop */}
          <div
            className={`fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 transition-opacity ${
              shouldAnimate ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
            style={{
              transitionDuration: '600ms',
              transitionTimingFunction: 'ease-in-out'
            }}
            onClick={handleClose}
          />

          {/* Sidebar panel */}
          <div
            className="fixed inset-y-0 right-0 w-screen max-w-full sm:max-w-xl lg:max-w-2xl z-50"
            style={{
              transform: shouldAnimate ? 'translateX(0)' : 'translateX(100%)',
              transition: 'transform 900ms cubic-bezier(0.16, 1, 0.3, 1)',
              willChange: 'transform'
            }}
          >
            <div className="h-full">
              <div className="flex h-full flex-col shadow-2xl relative overflow-hidden bg-gradient-to-br from-slate-200 to-slate-300">
                {/* Decorative circles */}
                <div className="absolute top-0 right-0 w-64 sm:w-96 h-64 sm:h-96 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                <div className="absolute bottom-0 left-0 w-64 sm:w-96 h-64 sm:h-96 bg-black/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto flex flex-col justify-center px-4 sm:px-6 md:px-8 py-4 sm:py-6 md:py-8 relative z-10 gap-6 sm:gap-8">

                  {/* Mobile Close Button - Top Left */}
                  <button
                    onClick={handleClose}
                    className="absolute top-4 left-4 sm:hidden p-2 bg-white/40 hover:bg-white/60 rounded-full transition-colors backdrop-blur-sm"
                    aria-label="Close menu"
                  >
                    <ChevronRight className="h-6 w-6 text-slate-700" />
                  </button>

                  {/* Menu Title */}
                  <div className="flex justify-center">
                    <div className="inline-flex items-center gap-3 font-normal text-lg sm:text-xl uppercase tracking-wide text-slate-700 px-6 py-3">
                      <MenuIcon className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.5} />
                      <span className="font-bold">Меню</span>
                    </div>
                  </div>

                  {/* Calendar Section */}
                  <div className="w-full flex justify-center">
                    <div className="bg-white/95 backdrop-blur-sm rounded-2xl sm:rounded-3xl shadow-2xl p-6 sm:p-8 w-full max-w-lg">
                      {/* Month Navigation */}
                      <div className="flex items-center justify-between mb-6 sm:mb-8">
                        <button
                          onClick={handlePrevMonth}
                          className="p-2.5 sm:p-3 hover:bg-slate-100 rounded-lg sm:rounded-xl transition-colors"
                        >
                          <ChevronLeft className="h-6 w-6 sm:h-7 sm:w-7 text-slate-600" />
                        </button>
                        <h3 className="text-xl sm:text-2xl font-bold text-slate-900 capitalize">
                          {format(calendarMonth, 'MMMM yyyy', { locale: bg })}
                        </h3>
                        <button
                          onClick={handleNextMonth}
                          className="p-2.5 sm:p-3 hover:bg-slate-100 rounded-lg sm:rounded-xl transition-colors"
                        >
                          <ChevronRight className="h-6 w-6 sm:h-7 sm:w-7 text-slate-600" />
                        </button>
                      </div>

                      {/* Day Labels */}
                      <div className="grid grid-cols-7 gap-2 sm:gap-3 mb-3 sm:mb-4">
                        {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map((day) => (
                          <div key={day} className="text-center text-sm sm:text-base font-semibold text-slate-500 py-2">
                            {day}
                          </div>
                        ))}
                      </div>

                      {/* Calendar Grid */}
                      <div className="grid grid-cols-7 gap-2 sm:gap-3">
                        {/* Empty cells for days before month starts */}
                        {Array.from({ length: firstDayOffset }).map((_, index) => (
                          <div key={`empty-${index}`} />
                        ))}

                        {/* Days of month */}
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
                                aspect-square rounded-xl p-2 sm:p-3
                                text-sm sm:text-base font-semibold
                                transition-all duration-150
                                ${isSelected
                                  ? 'bg-slate-700 text-white shadow-lg scale-105'
                                  : isTodayDate
                                  ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                  : isPast
                                  ? 'text-slate-300 cursor-not-allowed'
                                  : 'text-slate-700 hover:bg-slate-100'
                                }
                              `}
                            >
                              {format(day, 'd')}
                            </button>
                          );
                        })}
                      </div>

                      {/* Today Button */}
                      <button
                        onClick={handleTodayClick}
                        className="w-full mt-6 sm:mt-8 py-3 sm:py-4 bg-slate-700 text-white rounded-xl font-bold hover:bg-slate-800 transition-colors text-base sm:text-lg shadow-lg hover:shadow-xl"
                      >
                        Днес
                      </button>
                    </div>
                  </div>

                  {/* Admin Button */}
                  <div className="w-full flex justify-center">
                    <button
                      onClick={handleAdminClick}
                      className="w-full max-w-lg px-6 sm:px-8 py-4 sm:py-5 rounded-xl sm:rounded-2xl font-bold text-lg sm:text-xl tracking-wide bg-slate-700 text-white hover:bg-slate-800 hover:scale-105 active:scale-100 transition-all duration-300 shadow-xl hover:shadow-slate-700/50 flex items-center justify-center gap-3"
                    >
                      <Shield className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2.5} />
                      <span>Администраторски Панел</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
