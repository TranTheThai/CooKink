import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { createPortal } from 'react-dom';

type DatePickerPopupProps = {
  selectedDate: Date;
  onSelect: (date: Date) => void;
  onClose: () => void;
  anchorEl: HTMLElement | null;
};

export default function DatePickerPopup({
  selectedDate,
  onSelect,
  onClose,
  anchorEl,
}: DatePickerPopupProps) {
  const [currentMonth, setCurrentMonth] = useState(
    new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );
  const popupRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});

  useEffect(() => {
    if (anchorEl) {
      const rect = anchorEl.getBoundingClientRect();
      setStyle({
        top: rect.bottom + 8,
        left: rect.right - 320, // Align right edge
      });
    }
  }, [anchorEl]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        popupRef.current &&
        !popupRef.current.contains(e.target as Node) &&
        (!anchorEl || !anchorEl.contains(e.target as Node))
      ) {
        onClose();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', onClose, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', onClose, true);
    };
  }, [onClose, anchorEl]);

  const nextMonth = () =>
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  const prevMonth = () =>
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));

  const monthYearLabel = new Intl.DateTimeFormat('vi-VN', {
    month: 'long',
    year: 'numeric',
  }).format(currentMonth);
  const weekDays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  const getDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const days = [];
    for (let i = 0; i < firstDay; i++) {
      days.push({
        day: daysInPrevMonth - firstDay + i + 1,
        isCurrentMonth: false,
        date: new Date(year, month - 1, daysInPrevMonth - firstDay + i + 1),
      });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ day: i, isCurrentMonth: true, date: new Date(year, month, i) });
    }
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push({
        day: i,
        isCurrentMonth: false,
        date: new Date(year, month + 1, i),
      });
    }
    return days;
  };

  const isSameDay = (d1: Date, d2: Date) =>
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  const isToday = (d: Date) => isSameDay(d, new Date());

  if (!anchorEl) return null;

  return createPortal(
    <div
      ref={popupRef}
      style={style}
      className="fixed z-[9999] w-[320px] rounded-2xl border border-line bg-white p-4 shadow-2xl dark:border-[#33415f] dark:bg-[#0f1623]"
    >
      <div className="mb-4 flex items-center justify-between">
        <h4 className="font-bold capitalize text-ink dark:text-white">
          {monthYearLabel}
        </h4>
        <div className="flex items-center gap-2">
          <button
            onClick={prevMonth}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-[#1b2a46]"
          >
            <ChevronLeft size={18} className="text-slate-600 dark:text-slate-300" />
          </button>
          <button
            onClick={nextMonth}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-[#1b2a46]"
          >
            <ChevronRight size={18} className="text-slate-600 dark:text-slate-300" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-y-2 text-center">
        {weekDays.map((d) => (
          <div key={d} className="mb-1 text-[12px] font-bold text-slate-400">
            {d}
          </div>
        ))}
        {getDays().map((d, i) => {
          const selected = isSameDay(d.date, selectedDate);
          const today = isToday(d.date);
          return (
            <div key={i} className="flex justify-center">
              <button
                onClick={() => {
                  onSelect(d.date);
                  onClose();
                }}
                className={`flex h-9 w-9 items-center justify-center rounded-full text-[14px] font-medium transition ${
                  selected
                    ? 'bg-gradient-to-tr from-[#6f63ff] to-[#3ba4ff] text-white shadow-md'
                    : !d.isCurrentMonth
                    ? 'text-slate-300 hover:bg-slate-50 dark:text-slate-600 dark:hover:bg-[#1b2a46]'
                    : today
                    ? 'bg-violet-50 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300'
                    : 'text-ink hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#1b2a46]'
                }`}
              >
                {d.day}
              </button>
            </div>
          );
        })}
      </div>
    </div>,
    document.body
  );
}
