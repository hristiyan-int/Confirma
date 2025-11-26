'use client';

import { useRef } from 'react';
import { Calendar, Clock, Grid3x3, Table2, X } from 'lucide-react';
import { ViewMode, DateFilter } from '@/types/booking';

interface Props {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  dateFilter: DateFilter;
  setDateFilter: (filter: DateFilter) => void;
  filteredCount: number;
}

export default function BookingsFilter({
  viewMode,
  setViewMode,
  dateFilter,
  setDateFilter,
  filteredCount,
}: Props) {
  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);

  return (
    <div className="bg-white/70 backdrop-blur-xl rounded-2xl shadow-lg border border-white/50 py-5 px-4 sm:py-6 sm:px-6 lg:py-7 lg:px-8">
      <div className="grid grid-cols-1 md:grid-cols-[minmax(auto,max-content)_1fr_minmax(auto,max-content)] items-stretch gap-3 sm:gap-4 lg:gap-5 w-full">
        {/* View Mode Buttons */}
        <div className="flex items-stretch gap-2 justify-start md:justify-start">
          <button
            onClick={() => setViewMode('timeline')}
            className={`flex items-center gap-2 rounded-xl transition-all duration-300 whitespace-nowrap flex-1 sm:flex-none justify-center h-full px-4 py-2.5 font-bold text-sm ${
              viewMode === 'timeline'
                ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/30'
                : 'bg-white/50 backdrop-blur-sm text-slate-600 hover:bg-white/80 border border-white/50'
            }`}
          >
            <Grid3x3 className="w-5 h-5 flex-shrink-0" />
            <span className="hidden md:inline">График</span>
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`flex items-center gap-2 rounded-xl transition-all duration-300 whitespace-nowrap flex-1 sm:flex-none justify-center h-full px-4 py-2.5 font-bold text-sm ${
              viewMode === 'table'
                ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/30'
                : 'bg-white/50 backdrop-blur-sm text-slate-600 hover:bg-white/80 border border-white/50'
            }`}
          >
            <Table2 className="w-5 h-5 flex-shrink-0" />
            <span className="hidden md:inline">Таблица</span>
          </button>
        </div>

        {/* Date Filters */}
        <div className="flex items-stretch justify-between gap-2 md:gap-3 lg:gap-5 md:px-1 lg:px-2 xl:px-8">
          <div
            className="rounded-xl cursor-pointer flex-1 bg-white/60 backdrop-blur-sm border border-white/50 hover:bg-white/80 transition-all duration-200 px-3 py-2.5 shadow-sm"
            onClick={() => {
              startDateRef.current?.showPicker?.();
              startDateRef.current?.focus();
            }}
          >
            <div className="flex flex-col gap-0.5 justify-center items-center h-full">
              <span className="text-[9px] sm:text-[10px] font-bold text-blue-500/70 uppercase tracking-wider leading-tight text-center">От дата</span>
              <div className="text-xs md:text-sm lg:text-base font-bold text-slate-800 whitespace-nowrap leading-tight text-center">
                {dateFilter.startDate || 'дд.мм.гггг'}
              </div>
            </div>
            <input
              ref={startDateRef}
              type="date"
              value={dateFilter.startDate}
              onChange={(e) => setDateFilter({ ...dateFilter, startDate: e.target.value })}
              className="absolute w-px h-px opacity-0 pointer-events-none"
            />
          </div>

          <div
            className="rounded-xl cursor-pointer flex-1 bg-white/60 backdrop-blur-sm border border-white/50 hover:bg-white/80 transition-all duration-200 px-3 py-2.5 shadow-sm"
            onClick={() => {
              endDateRef.current?.showPicker?.();
              endDateRef.current?.focus();
            }}
          >
            <div className="flex flex-col gap-0.5 justify-center items-center h-full">
              <span className="text-[9px] sm:text-[10px] font-bold text-blue-500/70 uppercase tracking-wider leading-tight text-center">До дата</span>
              <div className="text-xs md:text-sm lg:text-base font-bold text-slate-800 whitespace-nowrap leading-tight text-center">
                {dateFilter.endDate || 'дд.мм.гггг'}
              </div>
            </div>
            <input
              ref={endDateRef}
              type="date"
              value={dateFilter.endDate}
              onChange={(e) => setDateFilter({ ...dateFilter, endDate: e.target.value })}
              className="absolute w-px h-px opacity-0 pointer-events-none"
            />
          </div>
        </div>

        {/* Info Cards */}
        <div className="flex items-stretch justify-end gap-2 h-full">
          <div className="hidden lg:flex items-center gap-2 rounded-xl h-full bg-gradient-to-r from-blue-500 to-cyan-500 text-white px-3 py-2.5 shadow-lg shadow-blue-500/20">
            <Clock className="w-5 h-5 flex-shrink-0" />
            <div className="flex flex-col gap-0.5 justify-center">
              <div className="text-[8px] font-semibold opacity-80 tracking-wide whitespace-nowrap leading-tight">РАБОТНО ВРЕМЕ</div>
              <div className="text-sm font-bold leading-tight whitespace-nowrap">9:00—18:00</div>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl flex-1 md:flex-none justify-center md:justify-start h-full bg-white/60 backdrop-blur-sm border border-white/50 px-3 py-2.5 shadow-sm">
            <Calendar className="w-5 h-5 flex-shrink-0 text-blue-500" />
            <div className="flex flex-col gap-0.5 justify-center">
              <div className="hidden sm:block text-[8px] font-semibold text-blue-500/70 tracking-wide whitespace-nowrap leading-tight">РЕЗЕРВАЦИИ</div>
              <div className="text-xl sm:text-2xl font-bold leading-none text-slate-800">{filteredCount}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Clear Filters */}
      {(dateFilter.startDate || dateFilter.endDate) && (
        <div className="mt-5 pt-5 border-t border-slate-200">
          <button
            onClick={() => setDateFilter({ startDate: '', endDate: '' })}
            className="flex items-center gap-2 px-4 py-2 text-sm text-slate-600 hover:text-slate-900 font-medium hover:bg-slate-100 rounded-lg transition-all"
          >
            <X className="h-4 w-4" />
            Изчисти филтрите
          </button>
        </div>
      )}
    </div>
  );
}
