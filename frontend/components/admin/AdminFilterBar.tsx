'use client';

import { useState, useRef, Fragment } from 'react';
import { Search, Calendar, ChevronDown, Trash2, ArrowUpDown, Download } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { bg } from 'date-fns/locale';
import { Listbox, Transition } from '@headlessui/react';
import { createPortal } from 'react-dom';
import { ScreenSize, SortOption, DateFilter, sortOptions } from '@/types/admin';
import { rv } from '@/lib/admin-styles';
import AdminDateRangePicker from './AdminDateRangePicker';

interface Props {
  screenSize: ScreenSize;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  dateFilter: DateFilter;
  setDateFilter: (filter: DateFilter) => void;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
  showAllBookings: boolean;
  setShowAllBookings: (show: boolean) => void;
  selectedCount: number;
  onBulkDelete: () => void;
  onClearFilters: () => void;
  onDownload?: () => void;
}

export default function AdminFilterBar({
  screenSize,
  searchQuery,
  setSearchQuery,
  dateFilter,
  setDateFilter,
  sortBy,
  setSortBy,
  showAllBookings,
  setShowAllBookings,
  selectedCount,
  onBulkDelete,
  onClearFilters,
  onDownload,
}: Props) {
  const [dateRangeCalendarOpen, setDateRangeCalendarOpen] = useState(false);
  const sortButtonRef = useRef<HTMLButtonElement>(null);
  const dateRangeButtonRef = useRef<HTMLButtonElement>(null);
  const [sortButtonRect, setSortButtonRect] = useState<DOMRect | null>(null);
  const [dateRangeButtonRect, setDateRangeButtonRect] = useState<DOMRect | null>(null);

  return (
    <div
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.6)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderRadius: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
        border: '1px solid rgba(255, 255, 255, 0.4)',
        padding: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
        marginBottom: rv(screenSize, '0.375rem', '0.5rem', '0.75rem', '1rem') as string,
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
        flexShrink: 0,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string }}>
        {/* Search Row */}
        <div style={{ position: 'relative', width: '100%' }}>
          <Search
            style={{
              position: 'absolute',
              left: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
              top: '50%',
              transform: 'translateY(-50%)',
              width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
              height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string,
              color: '#94a3b8',
            }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Търсене по име или ID..."
            style={{
              width: '100%',
              paddingLeft: rv(screenSize, '1.5rem', '1.75rem', '2rem', '2.5rem') as string,
              paddingRight: rv(screenSize, '0.5rem', '0.625rem', '0.75rem', '1rem') as string,
              paddingTop: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
              paddingBottom: rv(screenSize, '0.375rem', '0.5rem', '0.625rem', '0.75rem') as string,
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
              border: '1px solid rgba(255, 255, 255, 0.8)',
              borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
              fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
              color: '#2d5a87',
              boxSizing: 'border-box',
              transition: 'all 200ms ease',
            }}
          />
        </div>

        {/* Filters Row */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string, alignItems: 'center' }}>
          {/* Date Range Picker */}
          <div style={{ position: 'relative', flex: '1', minWidth: rv(screenSize, '80px', '100px', '120px', '150px') as string }}>
            <button
              ref={dateRangeButtonRef}
              onClick={() => {
                if (dateRangeButtonRef.current) {
                  setDateRangeButtonRect(dateRangeButtonRef.current.getBoundingClientRect());
                }
                setDateRangeCalendarOpen(!dateRangeCalendarOpen);
              }}
              style={{
                width: '100%',
                padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                backgroundColor: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                color: (dateFilter.startDate || dateFilter.endDate) ? '#0f172a' : '#94a3b8',
                cursor: 'pointer',
                transition: 'all 200ms ease',
                textAlign: 'left',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
              }}
            >
              <span>
                {dateFilter.startDate && dateFilter.endDate
                  ? `${format(parseISO(dateFilter.startDate), 'dd MMM', { locale: bg })} - ${format(parseISO(dateFilter.endDate), 'dd MMM', { locale: bg })}`
                  : dateFilter.startDate
                  ? `${format(parseISO(dateFilter.startDate), 'dd MMM yyyy', { locale: bg })} - ...`
                  : 'Период'}
              </span>
              <Calendar style={{ width: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, height: rv(screenSize, '0.75rem', '0.875rem', '1rem', '1.125rem') as string, color: '#64748b' }} />
            </button>
          </div>

          {/* Sort Dropdown */}
          <div style={{ position: 'relative', flex: '1', minWidth: rv(screenSize, '80px', '100px', '120px', '150px') as string }}>
            <Listbox value={sortBy} onChange={(value: SortOption) => setSortBy(value)}>
              {({ open }) => {
                if (open && sortButtonRef.current && typeof window !== 'undefined') {
                  requestAnimationFrame(() => {
                    if (sortButtonRef.current) {
                      setSortButtonRect(sortButtonRef.current.getBoundingClientRect());
                    }
                  });
                }
                return (
                  <>
                    <Listbox.Button
                      ref={sortButtonRef}
                      style={{
                        width: '100%',
                        padding: rv(screenSize, '0.375rem 1.5rem 0.375rem 0.5rem', '0.5rem 1.75rem 0.5rem 0.625rem', '0.625rem 2rem 0.625rem 0.75rem', '0.75rem 2.25rem 0.75rem 1rem') as string,
                        backgroundColor: 'white',
                        border: '1px solid #e2e8f0',
                        borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                        fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                        color: '#2d5a87',
                        cursor: 'pointer',
                        textAlign: 'left',
                        boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string, overflow: 'hidden' }}>
                        <ArrowUpDown style={{
                          width: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                          height: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                          color: '#64748b',
                          flexShrink: 0,
                        }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {sortOptions.find(opt => opt.value === sortBy)?.label}
                        </span>
                      </span>
                      <span style={{ position: 'absolute', right: '0.5rem', top: '50%', transform: 'translateY(-50%)' }}>
                        <ChevronDown style={{ width: '0.75rem', height: '0.75rem', color: '#64748b', transition: 'transform 200ms', transform: open ? 'rotate(180deg)' : '' }} />
                      </span>
                    </Listbox.Button>

                    {open && sortButtonRect && typeof window !== 'undefined' && createPortal(
                      <Transition as={Fragment} show={open} leave="transition ease-in duration-100" leaveFrom="opacity-100" leaveTo="opacity-0">
                        <Listbox.Options
                          className="animate-scale-in"
                          style={{
                            position: 'fixed',
                            zIndex: 9999,
                            top: `${sortButtonRect.bottom + 4}px`,
                            left: `${sortButtonRect.left}px`,
                            width: `${sortButtonRect.width}px`,
                            backgroundColor: 'white',
                            border: '1px solid #e2e8f0',
                            borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                            padding: rv(screenSize, '0.125rem 0', '0.25rem 0', '0.375rem 0', '0.5rem 0') as string,
                            outline: 'none',
                            maxHeight: rv(screenSize, '150px', '180px', '200px', '250px') as string,
                            overflowY: 'auto',
                          }}
                        >
                          {sortOptions.map((option) => (
                            <Listbox.Option key={option.value} value={option.value} style={{ cursor: 'pointer' }}>
                              {({ active, selected }) => (
                                <div
                                  style={{
                                    padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                                    fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                                    backgroundColor: active ? '#eff6ff' : 'white',
                                    color: selected ? '#1e40af' : active ? '#1e40af' : '#0f172a',
                                    fontWeight: selected ? 600 : 400,
                                  }}
                                >
                                  {option.label}
                                </div>
                              )}
                            </Listbox.Option>
                          ))}
                        </Listbox.Options>
                      </Transition>,
                      document.body
                    )}
                  </>
                );
              }}
            </Listbox>
          </div>

          {/* Clear Filters */}
          {(searchQuery || dateFilter.startDate || dateFilter.endDate) && (
            <button
              onClick={onClearFilters}
              style={{
                padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                color: '#4a7099',
                fontWeight: 500,
                backgroundColor: 'transparent',
                border: 'none',
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              Изчисти
            </button>
          )}

          {/* Bulk Delete */}
          {selectedCount > 0 && (
            <button
              onClick={onBulkDelete}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                backgroundColor: 'rgba(254, 202, 202, 0.8)',
                color: '#991b1b',
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                fontWeight: 600,
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                border: '1px solid rgba(252, 165, 165, 0.6)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <Trash2 style={{ width: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, height: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, color: '#f87171' }} />
              <span>Изтрий ({selectedCount})</span>
            </button>
          )}

          {/* Show All Toggle */}
          <button
            onClick={() => {
              setShowAllBookings(!showAllBookings);
              if (!showAllBookings) {
                setDateFilter({ startDate: '', endDate: '' });
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
              padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
              backgroundColor: showAllBookings ? 'rgba(91, 159, 237, 0.1)' : '#5B9FED',
              color: showAllBookings ? '#5B9FED' : 'white',
              fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
              fontWeight: 500,
              borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
              border: 'none',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 200ms',
            }}
          >
            {showAllBookings ? 'Всички' : 'Днес'}
          </button>

          {/* Download Button */}
          {onDownload && (
            <button
              onClick={onDownload}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                padding: rv(screenSize, '0.375rem 0.5rem', '0.5rem 0.625rem', '0.625rem 0.75rem', '0.75rem 1rem') as string,
                backgroundColor: 'rgba(91, 159, 237, 0.1)',
                color: '#5B9FED',
                fontSize: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string,
                fontWeight: 500,
                borderRadius: rv(screenSize, '0.25rem', '0.375rem', '0.5rem', '0.625rem') as string,
                border: 'none',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 200ms',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(91, 159, 237, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(91, 159, 237, 0.1)';
              }}
            >
              <Download style={{ width: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string, height: rv(screenSize, '0.625rem', '0.75rem', '0.875rem', '1rem') as string }} />
              <span>Изтегли</span>
            </button>
          )}

        </div>
      </div>

      {/* Date Range Calendar */}
      {dateRangeCalendarOpen && dateRangeButtonRect && typeof window !== 'undefined' && (
        <AdminDateRangePicker
          screenSize={screenSize}
          dateFilter={dateFilter}
          setDateFilter={(filter) => {
            setDateFilter(filter);
            // When a date period is selected, automatically switch to "Всички" mode
            if (filter.startDate || filter.endDate) {
              setShowAllBookings(true);
            }
          }}
          buttonRect={dateRangeButtonRect}
          onClose={() => setDateRangeCalendarOpen(false)}
        />
      )}
    </div>
  );
}
