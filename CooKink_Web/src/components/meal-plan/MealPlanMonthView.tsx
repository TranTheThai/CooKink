import React from 'react';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import type { MealPlanItem } from '../../types/mealPlan';
import { formatLocalDateKey } from './mealPlanAccess';

type MealPlanMonthViewProps = {
  itemsByDate: Record<string, MealPlanItem[]>;
  currentDate: Date;
  onRemoveItem?: (dateKey: string, itemId: string) => void;
  onAddItemClick?: (dateKey: string) => void;
  onDateClick?: (date: Date) => void;
  onAddDayClick?: (date: Date) => void;
  isPremium?: boolean;
};

const getDaysInMonth = (year: number, month: number) => {
  return new Date(year, month + 1, 0).getDate();
};

const getFirstDayOfMonth = (year: number, month: number) => {
  const day = new Date(year, month, 1).getDay();
  return day === 0 ? 6 : day - 1; // 0 is Monday, 6 is Sunday
};

export default function MealPlanMonthView({
  itemsByDate,
  currentDate,
  onRemoveItem,
  onAddItemClick,
  onDateClick,
  onAddDayClick,
  isPremium = true,
}: MealPlanMonthViewProps) {
  const { t } = useTranslation();
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const days = [];
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(new Date(year, month, i));
  }
  const remaining = 42 - days.length;
  for (let i = 0; i < remaining; i++) {
    days.push(null);
  }

  const weekDays = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'];

  return (
    <div className="relative flex flex-col rounded-3xl bg-surface p-4 shadow-sm ring-1 ring-slate-100 dark:bg-surface-dark dark:ring-[#2a364d]">
      {!isPremium && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-3xl bg-white/40 backdrop-blur-sm dark:bg-[#0f1623]/40">
          <div className="flex w-full max-w-[320px] flex-col items-center rounded-2xl bg-white p-6 text-center shadow-2xl dark:bg-[#1b2a46]">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-[#6f63ff] to-[#3ba4ff] text-white shadow-lg">
              <Lock size={24} />
            </div>
            <h3 className="mb-2 text-lg font-bold text-ink dark:text-white">
              Tính năng dành cho Premium
            </h3>
            <p className="mb-6 text-[14px] leading-relaxed text-slate-500 dark:text-slate-400">
              Nâng cấp Premium để xem và quản lý kế hoạch nấu ăn theo tháng.
            </p>
            <button className="w-full rounded-xl bg-gradient-to-tr from-[#6f63ff] to-[#3ba4ff] py-3 text-[14px] font-bold text-white shadow-md transition hover:opacity-90">
              Nâng cấp Premium
            </button>
          </div>
        </div>
      )}

      <div className={`flex flex-col ${!isPremium ? 'pointer-events-none select-none opacity-40 blur-sm' : ''}`}>
        <div className="grid grid-cols-7 gap-2 pb-2">
          {weekDays.map((day) => (
            <div key={day} className="text-center text-[13px] font-bold text-slate-500 uppercase">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-2">
        {days.map((date, index) => {
          if (!date) {
            return <div key={`empty-${index}`} className="h-24 rounded-2xl bg-slate-50/50 dark:bg-[#131b2b]/50" />;
          }

          const dateKey = formatLocalDateKey(date);
          const items = itemsByDate[dateKey] || [];
          const isToday = dateKey === formatLocalDateKey(new Date());

          return (
            <div
              key={dateKey}
              onClick={() => onDateClick?.(date)}
              className={`flex h-24 flex-col items-start overflow-hidden rounded-2xl border border-transparent p-2 transition-colors hover:border-violet-300 hover:bg-violet-50 dark:hover:border-violet-600 dark:hover:bg-violet-900/20 cursor-pointer ${
                isToday ? 'bg-[#f5f7ff] ring-1 ring-[#5d6de0] dark:bg-[#1b2a46] dark:ring-[#b8c9ff]' : 'bg-slate-50 dark:bg-[#131b2b]'
              }`}
            >
              <div className="flex w-full flex-row items-center justify-between mb-1">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[13px] font-bold ${
                    isToday ? 'bg-[#5d6de0] text-white dark:bg-[#b8c9ff] dark:text-[#1b2a46]' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {date.getDate()}
                </span>
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddDayClick?.(date);
                  }}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-[#5d6de0] transition dark:hover:bg-[#23314a] dark:hover:text-[#b8c9ff]"
                  title={t('mealPlan.addRecipe', 'Thêm món')}
                >
                  <span className="text-lg leading-none">+</span>
                </div>
              </div>

              <div className="mt-1 flex w-full flex-row flex-wrap gap-1.5">
                {items.slice(0, items.length > 3 ? 2 : 3).map((item) => (
                  <img
                    key={item._id}
                    src={item.recipe.coverImage}
                    alt={item.recipe.title}
                    className="h-10 w-10 rounded-lg object-cover shadow-sm ring-1 ring-black/5 dark:ring-white/10"
                    title={item.recipe.title}
                  />
                ))}
                {items.length > 3 && (
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-[12px] font-bold text-slate-600 ring-1 ring-black/5 dark:bg-[#23314a] dark:text-slate-300 dark:ring-white/10">
                    +{items.length - 2}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </div>
  );
}
