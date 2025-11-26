'use client';

import { useState, useEffect } from 'react';
import { Menu as MenuIcon, ChevronLeft, ChevronRight, CalendarCheck, Shield } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday, isSameDay } from 'date-fns';
import { bg } from 'date-fns/locale';
import { useRouter } from 'next/navigation';
import { PopUp } from './PopUp';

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
          rounded-[14px] sm:rounded-[16px] md:rounded-[18px] xl:rounded-[22px] 2xl:rounded-[26px] p-4 sm:p-6 md:p-8 xl:p-10 2xl:p-12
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
        <div className="text-center w-full flex flex-col items-center justify-center h-full text-[#2d5a87]">
          {/* Hamburger Icon */}
          <div className="flex justify-center">
            <MenuIcon className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 xl:w-14 xl:h-14 2xl:w-16 2xl:h-16 text-[#2d5a87]" strokeWidth={2} />
          </div>
        </div>
      </div>

      {/* Menu Popup */}
      <PopUp
        isOpen={isMenuOpen}
        currentDate={currentDate}
        onClose={handleClose}
        mode="menu"
        menuContent={
          <>
                  {/* Month Navigation */}
                  <div className="w-full max-w-[260px] sm:max-w-[290px] md:max-w-[320px] xl:max-w-[380px] 2xl:max-w-[440px] space-y-4 sm:space-y-5 md:space-y-6 xl:space-y-8 2xl:space-y-10">
                    <div className="flex items-center justify-between px-1 sm:px-2 md:px-2 xl:px-3">
                      <button
                        onClick={handlePrevMonth}
                        className="p-1.5 sm:p-2 md:p-2 xl:p-2.5 2xl:p-3 hover:bg-slate-200/30 rounded-full transition-all"
                      >
                        <ChevronLeft className="h-5 w-5 sm:h-5 sm:w-5 md:h-6 md:w-6 xl:h-7 xl:w-7 2xl:h-8 2xl:w-8 text-[#4a7099]" />
                      </button>
                      <h3 className="text-base sm:text-base md:text-lg xl:text-xl 2xl:text-2xl font-semibold text-[#2d5a87] capitalize">
                        {format(calendarMonth, 'MMMM yyyy', { locale: bg })}
                      </h3>
                      <button
                        onClick={handleNextMonth}
                        className="p-1.5 sm:p-2 md:p-2 xl:p-2.5 2xl:p-3 hover:bg-slate-200/30 rounded-full transition-all"
                      >
                        <ChevronRight className="h-5 w-5 sm:h-5 sm:w-5 md:h-6 md:w-6 xl:h-7 xl:w-7 2xl:h-8 2xl:w-8 text-[#4a7099]" />
                      </button>
                    </div>

                    {/* Calendar */}
                    <div className="space-y-2 sm:space-y-2.5 md:space-y-3 xl:space-y-4 !mt-4 sm:!mt-5 md:!mt-6 xl:!mt-8 2xl:!mt-10">
                      {/* Day Labels */}
                      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 md:gap-1.5 xl:gap-2 2xl:gap-2.5">
                        {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map((day) => (
                          <div key={day} className="text-center text-[10px] sm:text-xs md:text-xs xl:text-sm 2xl:text-base font-medium text-[#5a7fa0] uppercase">
                            {day}
                          </div>
                        ))}
                      </div>

                      {/* Calendar Grid */}
                      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 md:gap-1.5 xl:gap-2 2xl:gap-2.5">
                        {/* Empty cells */}
                        {Array.from({ length: firstDayOffset }).map((_, index) => (
                          <div key={`empty-${index}`} className="aspect-square" />
                        ))}

                        {/* Days */}
                        {daysInMonth.map((day) => {
                          const isSelected = isSameDay(day, currentDate);
                          const isTodayDate = isToday(day);
                          const isPast = day < new Date() && !isTodayDate;
                          const isWeekend = day.getDay() === 0 || day.getDay() === 6;

                          return (
                            <button
                              key={day.toISOString()}
                              onClick={() => handleDateSelect(day)}
                              disabled={isPast || isWeekend}
                              className={`
                                aspect-square rounded-md sm:rounded-lg md:rounded-lg xl:rounded-xl p-0.5 sm:p-1 md:p-1 xl:p-1.5 flex items-center justify-center
                                text-xs sm:text-xs md:text-sm xl:text-base 2xl:text-lg font-medium transition-all
                                ${isSelected
                                  ? 'bg-[#5B9FED] text-white scale-105'
                                  : isTodayDate
                                  ? 'bg-white text-[#2d5a87] ring-1 ring-[#5B9FED]'
                                  : isPast || isWeekend
                                  ? 'text-slate-300 cursor-not-allowed'
                                  : 'text-[#4a7099] hover:bg-white/50'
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
                  <div className="flex flex-col items-center gap-2 sm:gap-2.5 md:gap-3 xl:gap-4 mt-auto pt-6 sm:pt-7 md:pt-8 xl:pt-10 2xl:pt-12 w-full max-w-[160px] sm:max-w-[180px] md:max-w-[200px] xl:max-w-[240px] 2xl:max-w-[280px]">
                    <button
                      onClick={handleTodayClick}
                      className="w-full !py-1 sm:!py-1.5 md:!py-1.5 xl:!py-2 2xl:!py-3 bg-[#5B9FED] text-white rounded-full font-medium hover:bg-[#4A8FDC] transition-all shadow-sm flex items-center justify-center gap-1.5 sm:gap-2 md:gap-2 xl:gap-2.5 text-xs sm:text-sm md:text-sm xl:text-base 2xl:text-lg"
                    >
                      <CalendarCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-4 md:h-4 xl:w-5 xl:h-5 2xl:w-6 2xl:h-6" />
                      Днес
                    </button>
                    <button
                      onClick={handleAdminClick}
                      className="w-full !py-1 sm:!py-1.5 md:!py-1.5 xl:!py-2 2xl:!py-3 rounded-full font-medium bg-slate-300/70 text-[#2d5a87] hover:bg-slate-300/90 transition-all flex items-center justify-center gap-1.5 sm:gap-2 md:gap-2 xl:gap-2.5 text-xs sm:text-sm md:text-sm xl:text-base 2xl:text-lg"
                    >
                      <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-4 md:h-4 xl:w-5 xl:h-5 2xl:w-6 2xl:h-6" />
                      Админ панел
                    </button>
                  </div>
          </>
        }
      />
    </>
  );
}
