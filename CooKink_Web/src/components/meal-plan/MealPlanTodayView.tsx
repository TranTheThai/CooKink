import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useTranslation } from 'react-i18next';
import MealPlanRecipeCard from './MealPlanRecipeCard';
import type { MealPlanItem } from '../../types/mealPlan';
import Button from '../ui/Button';
import { formatLocalDateKey } from './mealPlanAccess';

type MealPlanTodayViewProps = {
  date: Date;
  items: MealPlanItem[];
  onRemoveItem: (dateKey: string, itemId: string) => void;
  onAddItemClick: (dateKey: string) => void;
  onViewDetails: (recipeId: string) => void;
};

export default function MealPlanTodayView({
  date,
  items,
  onRemoveItem,
  onAddItemClick,
  onViewDetails,
}: MealPlanTodayViewProps) {
  const { t } = useTranslation();
  const dateKey = formatLocalDateKey(date);

  const { setNodeRef, isOver } = useDroppable({
    id: dateKey,
    data: {
      type: 'Column',
      dateKey,
    },
  });

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="mb-6 flex items-center justify-between rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-slate-100 dark:bg-surface-dark dark:ring-[#2a364d]">
        <div>
          <h3 className="text-lg font-bold text-ink dark:text-white">
            {t('mealPlan.dayMenu', 'Thực đơn ngày')}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {new Intl.DateTimeFormat('vi-VN', {
              weekday: 'long',
              day: '2-digit',
              month: 'long',
              year: 'numeric',
            }).format(date)}
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => onAddItemClick(dateKey)}
        >
          <span className="text-xl leading-none">+</span>
          {t('mealPlan.addRecipe', 'Thêm món')}
        </Button>
      </div>

      <div
        ref={setNodeRef}
        className={`flex min-h-[300px] flex-col gap-3 rounded-3xl border-2 p-3 transition-colors ${
          isOver
            ? 'border-violet-400 bg-violet-50/50 dark:border-violet-600 dark:bg-violet-900/20'
            : 'border-transparent bg-slate-50 dark:bg-[#131b2b]'
        }`}
      >
        <SortableContext items={items.map((i) => i._id)} strategy={verticalListSortingStrategy}>
          {items.map((item) => (
            <MealPlanRecipeCard
              key={item._id}
              item={item}
              variant="today"
              onRemove={(id) => onRemoveItem(dateKey, id)}
              onViewDetails={onViewDetails}
            />
          ))}
        </SortableContext>

        {items.length === 0 && (
          <div className="flex h-full flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center dark:border-[#33415f]">
            <p className="text-[15px] font-medium text-slate-500 dark:text-slate-400">
              {t('mealPlan.emptyDay', 'Chưa có món ăn nào được thêm')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
