import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable';
import { useTranslation } from 'react-i18next';
import MealPlanRecipeCard from './MealPlanRecipeCard';
import type { MealPlanItem } from '../../types/mealPlan';
import { formatLocalDateKey } from './mealPlanAccess';

type MealPlanWeekViewProps = {
  itemsByDate: Record<string, MealPlanItem[]>;
  dates: Date[];
  onRemoveItem: (dateKey: string, itemId: string) => void;
  onAddItemClick: (dateKey: string) => void;
  onDateClick?: (date: Date) => void;
  onViewDetails: (recipeId: string) => void;
};

function DroppableColumn({
  date,
  dateKey,
  items,
  onRemoveItem,
  onAddItemClick,
  onDateClick,
  onViewDetails,
  isToday,
}: {
  date: Date;
  dateKey: string;
  items: MealPlanItem[];
  onRemoveItem: (dateKey: string, itemId: string) => void;
  onAddItemClick: (dateKey: string) => void;
  onDateClick?: (date: Date) => void;
  onViewDetails: (recipeId: string) => void;
  isToday?: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: dateKey,
    data: {
      type: 'Column',
      dateKey,
    },
  });

  const { t } = useTranslation();
  const dayName = new Intl.DateTimeFormat('vi-VN', { weekday: 'short' }).format(date);
  const dateNum = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(date);

  return (
    <div className="flex w-full flex-row gap-4 items-stretch">
      <div 
        onClick={() => onDateClick?.(date)}
        className="flex w-24 shrink-0 cursor-pointer flex-col items-center justify-center border-r border-line pr-4 transition-colors hover:bg-slate-50 dark:hover:bg-[#131b2b] rounded-l-xl"
      >
        <span className={`text-[15px] font-bold capitalize ${isToday ? 'text-[#6f63ff] dark:text-[#887eff]' : 'text-ink dark:text-white'}`}>
          {dayName}
        </span>
        <span className={`mb-2 text-[13px] font-medium ${isToday ? 'text-[#6f63ff]' : 'text-slate-500'}`}>
          {dateNum}
        </span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDateClick?.(date);
          }}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f5f7ff] text-[#5d6de0] transition hover:bg-[#e4e9ff] dark:bg-[#1b2a46] dark:text-[#b8c9ff] dark:hover:bg-[#233554]"
          title="Xem chi tiết ngày"
        >
          <span className="text-lg leading-none">+</span>
        </button>
      </div>

      <div
        ref={setNodeRef}
        className={`flex min-h-[120px] flex-1 flex-row items-center gap-3 overflow-x-auto rounded-2xl border-2 p-3 transition-colors ${
          isOver
            ? 'border-violet-400 bg-violet-50/50 dark:border-violet-600 dark:bg-violet-900/20'
            : isToday
            ? 'border-[#6f63ff]/30 bg-[#6f63ff]/[0.02] dark:border-[#887eff]/30 dark:bg-[#1b2a46]/30'
            : 'border-transparent bg-slate-50 dark:bg-[#131b2b]'
        }`}
      >
        <SortableContext items={items.map((i) => i._id)} strategy={horizontalListSortingStrategy}>
          {items.map((item) => (
            <MealPlanRecipeCard
              key={item._id}
              item={item}
              onRemove={(id) => onRemoveItem(dateKey, id)}
              onViewDetails={onViewDetails}
            />
          ))}
        </SortableContext>

        {items.length === 0 && (
          <div className="flex h-full flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 p-4 text-center dark:border-[#33415f]">
            <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
              {t('mealPlan.emptyDay', 'Chưa có món ăn nào được thêm')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MealPlanWeekView({
  itemsByDate,
  dates,
  onRemoveItem,
  onAddItemClick,
  onDateClick,
  onViewDetails,
}: MealPlanWeekViewProps) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-4">
      {dates.map((date) => {
        const dateKey = formatLocalDateKey(date);
        const items = itemsByDate[dateKey] || [];
        const isToday = dateKey === formatLocalDateKey(new Date());
        return (
          <DroppableColumn
            key={dateKey}
            date={date}
            dateKey={dateKey}
            items={items}
            isToday={isToday}
            onRemoveItem={onRemoveItem}
            onAddItemClick={onAddItemClick}
            onDateClick={onDateClick}
            onViewDetails={onViewDetails}
          />
        );
      })}
    </div>
  );
}
