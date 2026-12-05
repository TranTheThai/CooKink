import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  DndContext,
  closestCorners,
  pointerWithin,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { X, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import MealPlanWeekView from './MealPlanWeekView';
import MealPlanTodayView from './MealPlanTodayView';
import MealPlanMonthView from './MealPlanMonthView';
import MealPlanRecipeCard from './MealPlanRecipeCard';
import MealPlanRecipeSearch from './MealPlanRecipeSearch';
import DatePickerPopup from '../ui/DatePickerPopup';
import { isPremiumUser, isDateInCurrentWeek, clampDateToCurrentWeek, formatLocalDateKey } from './mealPlanAccess';
import {
  getMealPlanOverview,
  getTodayMealPlan,
  reorderMealPlan,
  rescheduleMealPlanItem,
  removeMealPlanItem,
  pinRecipeToMealPlan,
} from '../../services/mealPlan';
import type { MealPlanItem } from '../../types/mealPlan';
import type { RecipeListItem } from '../../services/recipes';

const getStartOfWeek = (d: Date) => {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(date.setDate(diff));
};

const getEndOfWeek = (d: Date) => {
  const start = getStartOfWeek(d);
  return new Date(start.setDate(start.getDate() + 6));
};

export type MealPlanModalProps = {
  open: boolean;
  onClose: () => void;
};

export default function MealPlanModal({ open, onClose }: MealPlanModalProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const { success, error: showErrorToast } = useToast();

  const isPremium = isPremiumUser(user);

  const [activeTab, setActiveTab] = useState<'today' | 'week' | 'month'>('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [itemsByDate, setItemsByDate] = useState<Record<string, MealPlanItem[]>>({});
  const [activeDragItem, setActiveDragItem] = useState<MealPlanItem | null>(null);

  const [searchTargetDate, setSearchTargetDate] = useState<string | null>(null);
  
  const [showDatePicker, setShowDatePicker] = useState(false);
  const datePickerBtnRef = React.useRef<HTMLButtonElement>(null);

  const fetchMealPlan = useCallback(async () => {
    if (!token || !open) return;
    try {
      if (!isPremium) {
        if (activeTab === 'month') {
          setItemsByDate({});
          return;
        }
        if (activeTab === 'today' && !isDateInCurrentWeek(currentDate)) {
          setItemsByDate({});
          return;
        }
      }

      const scope = activeTab === 'month' ? 'month' : 'week';
      const targetDate = !isPremium && activeTab === 'week' ? clampDateToCurrentWeek(currentDate) : currentDate;
      
      const res = await getMealPlanOverview({ scope, date: formatLocalDateKey(targetDate) }, token);
      const map: Record<string, MealPlanItem[]> = {};
      res.days.forEach((day) => {
        map[day.scheduledDate] = day.items;
      });
      setItemsByDate(map);
    } catch (error) {
      console.error('Failed to load meal plan', error);
      setItemsByDate({});
    }
  }, [token, activeTab, currentDate, open, isPremium]);

  useEffect(() => {
    if (open) {
      fetchMealPlan();
    }
  }, [fetchMealPlan, open]);

  const handlePrev = () => {
    const d = new Date(currentDate);
    if (activeTab === 'today') d.setDate(d.getDate() - 1);
    else if (activeTab === 'week') d.setDate(d.getDate() - 7);
    else if (activeTab === 'month') d.setMonth(d.getMonth() - 1);
    
    if (!isPremium) {
      if (activeTab === 'week' || activeTab === 'month') return;
      if (activeTab === 'today' && !isDateInCurrentWeek(d)) {
        showErrorToast({ title: 'Lỗi', message: 'Tài khoản Free chỉ hỗ trợ lập lịch trong tuần hiện tại.' });
        return;
      }
    }
    
    setCurrentDate(d);
  };

  const handleNext = () => {
    const d = new Date(currentDate);
    if (activeTab === 'today') d.setDate(d.getDate() + 1);
    else if (activeTab === 'week') d.setDate(d.getDate() + 7);
    else if (activeTab === 'month') d.setMonth(d.getMonth() + 1);

    if (!isPremium) {
      if (activeTab === 'week' || activeTab === 'month') return;
      if (activeTab === 'today' && !isDateInCurrentWeek(d)) {
        showErrorToast({ title: 'Lỗi', message: 'Tài khoản Free chỉ hỗ trợ lập lịch trong tuần hiện tại.' });
        return;
      }
    }

    setCurrentDate(d);
  };

  const handleDateSelect = (d: Date) => {
    if (!isPremium && !isDateInCurrentWeek(d)) {
      showErrorToast({ title: 'Lỗi', message: 'Tài khoản Free chỉ hỗ trợ lập lịch trong tuần hiện tại.' });
      return;
    }
    setCurrentDate(d);
  };

  const dateLabel = useMemo(() => {
    const formatOpts: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' };
    if (activeTab === 'today') {
      return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'long', year: 'numeric' }).format(currentDate);
    } else if (activeTab === 'week') {
      const start = getStartOfWeek(currentDate);
      const end = getEndOfWeek(currentDate);
      return `${start.getDate()} - ${end.getDate()} ${new Intl.DateTimeFormat('vi-VN', formatOpts).format(start)}`;
    } else {
      return new Intl.DateTimeFormat('vi-VN', formatOpts).format(currentDate);
    }
  }, [activeTab, currentDate]);

  const weekDates = useMemo(() => {
    const dates = [];
    const start = getStartOfWeek(currentDate);
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      dates.push(d);
    }
    return dates;
  }, [currentDate]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const activeDragContainerRef = React.useRef<string | null>(null);

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const { item } = active.data.current as any;
    setActiveDragItem(item);
    
    const containerId = Object.keys(itemsByDate).find(k => itemsByDate[k].some(i => i._id === active.id));
    activeDragContainerRef.current = containerId || null;
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;
    
    const activeContainer = Object.keys(itemsByDate).find(k => itemsByDate[k].some(i => i._id === active.id));
    const overId = over.id as string;
    const overContainer = over.data.current?.type === 'Column' ? overId : Object.keys(itemsByDate).find(k => itemsByDate[k].some(i => i._id === overId));

    if (!activeContainer || !overContainer || activeContainer === overContainer) {
      return;
    }

    setItemsByDate((prev) => {
      const activeItems = [...(prev[activeContainer] || [])];
      const overItems = [...(prev[overContainer] || [])];
      
      const activeIndex = activeItems.findIndex(i => i._id === active.id);
      const overIndex = over.data.current?.type === 'Column' ? overItems.length : overItems.findIndex(i => i._id === overId);

      const [item] = activeItems.splice(activeIndex, 1);
      overItems.splice(overIndex, 0, item);

      return {
        ...prev,
        [activeContainer]: activeItems,
        [overContainer]: overItems,
      };
    });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragItem(null);

    const initialContainer = activeDragContainerRef.current;
    activeDragContainerRef.current = null;

    if (!over) {
      // Revert optimistic UI if dropped outside
      const currentContainer = Object.keys(itemsByDate).find(k => itemsByDate[k].some(i => i._id === active.id));
      if (initialContainer && currentContainer && initialContainer !== currentContainer) {
        fetchMealPlan();
      }
      return;
    }

    const currentContainer = Object.keys(itemsByDate).find(k => itemsByDate[k].some(i => i._id === active.id));
    const overId = over.id as string;
    const overContainer = over.data.current?.type === 'Column' ? overId : Object.keys(itemsByDate).find(k => itemsByDate[k].some(i => i._id === overId));

    if (!initialContainer || !currentContainer || !overContainer) return;

    if (initialContainer === currentContainer) {
      // Reorder within the same container
      if (currentContainer === overContainer) {
        const activeIndex = itemsByDate[currentContainer].findIndex(i => i._id === active.id);
        const overIndex = over.data.current?.type === 'Column' ? itemsByDate[currentContainer].length : itemsByDate[currentContainer].findIndex(i => i._id === overId);
        
        if (activeIndex !== overIndex) {
          setItemsByDate((prev) => {
            const items = [...(prev[currentContainer] || [])];
            return { ...prev, [currentContainer]: arrayMove(items, activeIndex, overIndex) };
          });
          try {
            const orderedIds = arrayMove(itemsByDate[currentContainer], activeIndex, overIndex).map(i => i._id);
            await reorderMealPlan(currentContainer, orderedIds, token ?? undefined);
          } catch (e) {
            fetchMealPlan();
          }
        }
      }
    } else {
      // It was moved to a new container during onDragOver
      // API call to reschedule
      try {
        await rescheduleMealPlanItem(active.id as string, currentContainer, token ?? undefined);
        // We might want to reorder if overIndex changed
        const activeIndex = itemsByDate[currentContainer].findIndex(i => i._id === active.id);
        const overIndex = over.data.current?.type === 'Column' ? itemsByDate[currentContainer].length : itemsByDate[currentContainer].findIndex(i => i._id === overId);
        
        if (activeIndex !== overIndex) {
          // It was dropped at a specific position
          setItemsByDate((prev) => {
            const items = [...(prev[currentContainer] || [])];
            return { ...prev, [currentContainer]: arrayMove(items, activeIndex, overIndex) };
          });
          const orderedIds = arrayMove(itemsByDate[currentContainer], activeIndex, overIndex).map(i => i._id);
          await reorderMealPlan(currentContainer, orderedIds, token ?? undefined);
        } else {
          // Just reorder the current order
          const items = itemsByDate[currentContainer];
          await reorderMealPlan(currentContainer, items.map(i => i._id), token ?? undefined);
        }
      } catch (e) {
        fetchMealPlan();
      }
    }
  };

  const handleRemoveItem = async (dateKey: string, itemId: string) => {
    setItemsByDate((prev) => ({
      ...prev,
      [dateKey]: prev[dateKey].filter((i) => i._id !== itemId),
    }));
    try {
      await removeMealPlanItem(itemId, token ?? undefined);
    } catch (e) {
      showErrorToast({ title: 'Lỗi', message: 'Không thể xóa món ăn khỏi lịch.' });
      fetchMealPlan();
    }
  };

  const handleAddRecipeSelect = async (recipe: RecipeListItem) => {
    if (!searchTargetDate) return;
    try {
      await pinRecipeToMealPlan(recipe._id, searchTargetDate, token ?? undefined);
      success({ title: 'Thành công', message: 'Đã thêm món ăn vào lịch' });
      setSearchTargetDate(null);
      fetchMealPlan();
    } catch (error) {
      showErrorToast({ title: 'Lỗi', message: 'Không thể thêm món ăn' });
    }
  };

  const handleViewDetails = (recipeId: string) => {
    onClose();
    navigate(`/recipe/${recipeId}`);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm transition-opacity">
      <div className="relative flex h-[90vh] w-full max-w-[1200px] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-[#0f1623] dark:shadow-[#000000]/50">
        
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-line bg-surface px-5 py-4 dark:bg-surface-dark">
          <div className="flex items-center gap-4">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-r from-[#FF7AE8] via-[#8B5CF6] to-[#3BA4FF] text-white shadow-sm">
              <Calendar size={24} />
            </span>
            <h2 className="text-[22px] font-bold text-ink dark:text-white">
              {t('mealPlan.modal.title', 'Kế hoạch nấu ăn')}
            </h2>
          </div>
          
          <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-[#131b2b]">
            {['today', 'week', 'month'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`rounded-lg px-6 py-2 text-[15px] font-bold transition-all ${
                  activeTab === tab
                    ? 'bg-gradient-to-r from-[#FF7AE8] via-[#8B5CF6] to-[#3BA4FF] text-white shadow-sm'
                    : 'text-slate-500 hover:text-ink dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tab === 'today' ? 'Theo ngày' : tab === 'week' ? 'Theo tuần' : 'Theo tháng'}
              </button>
            ))}
          </div>

          <button
            onClick={onClose}
            className="rounded-full p-2 text-muted transition hover:bg-slate-100 hover:text-ink dark:hover:bg-[#1b2a46] dark:hover:text-white"
          >
            <X size={24} />
          </button>
        </div>

        {/* Date Navigator */}
        <div className="flex shrink-0 items-center justify-center px-6 py-4 relative">
          <div className="flex items-center gap-4">
            <button
              onClick={handlePrev}
              disabled={!isPremium && (activeTab === 'week' || activeTab === 'month')}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
                !isPremium && (activeTab === 'week' || activeTab === 'month')
                  ? 'bg-slate-50 text-slate-300 cursor-not-allowed dark:bg-[#131b2b] dark:text-slate-600'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#1b2a46] dark:text-slate-300 dark:hover:bg-[#233554]'
              }`}
              title={!isPremium && (activeTab === 'week' || activeTab === 'month') ? 'Tài khoản Free chỉ hỗ trợ lập lịch trong tuần hiện tại.' : undefined}
            >
              <ChevronLeft size={20} />
            </button>
            <div className="flex flex-col items-center">
              <span className="min-w-[160px] text-center text-[16px] font-bold text-ink dark:text-white">
                {dateLabel}
              </span>
              {!isPremium && activeTab === 'week' && (
                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  Chỉ lập lịch tuần hiện tại (Free)
                </span>
              )}
            </div>
            <button
              onClick={handleNext}
              disabled={!isPremium && (activeTab === 'week' || activeTab === 'month')}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
                !isPremium && (activeTab === 'week' || activeTab === 'month')
                  ? 'bg-slate-50 text-slate-300 cursor-not-allowed dark:bg-[#131b2b] dark:text-slate-600'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#1b2a46] dark:text-slate-300 dark:hover:bg-[#233554]'
              }`}
              title={!isPremium && (activeTab === 'week' || activeTab === 'month') ? 'Tài khoản Free chỉ hỗ trợ lập lịch trong tuần hiện tại.' : undefined}
            >
              <ChevronRight size={20} />
            </button>
            <div className="ml-2 h-6 w-px bg-line dark:bg-[#33415f]"></div>
            <button
              ref={datePickerBtnRef}
              onClick={() => setShowDatePicker(!showDatePicker)}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
                showDatePicker
                  ? 'bg-gradient-to-r from-[#FF7AE8] via-[#8B5CF6] to-[#3BA4FF] text-white shadow-md'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#1b2a46] dark:text-slate-300 dark:hover:bg-[#233554]'
              }`}
            >
              <Calendar size={18} />
            </button>
            {showDatePicker && (
              <DatePickerPopup
                selectedDate={currentDate}
                onSelect={handleDateSelect}
                onClose={() => setShowDatePicker(false)}
                anchorEl={datePickerBtnRef.current}
              />
            )}
          </div>
        </div>

        {/* Content */}
        <div className="relative flex min-h-0 flex-1 overflow-hidden bg-white px-6 pb-6 dark:bg-[#0f1623]">
          <div className="flex-1 overflow-y-auto">
            <DndContext
              sensors={sensors}
              collisionDetection={pointerWithin}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
            >
              {activeTab === 'week' && (
                <MealPlanWeekView
                  dates={weekDates}
                  itemsByDate={itemsByDate}
                  onRemoveItem={handleRemoveItem}
                  onAddItemClick={setSearchTargetDate}
                  onDateClick={(d) => {
                    setCurrentDate(d);
                    setActiveTab('today');
                  }}
                  onViewDetails={handleViewDetails}
                />
              )}
              {activeTab === 'month' && (
                <MealPlanMonthView
                  currentDate={currentDate}
                  itemsByDate={itemsByDate}
                  onRemoveItem={handleRemoveItem}
                  onAddItemClick={setSearchTargetDate}
                  onDateClick={(d) => {
                    setCurrentDate(d);
                    setActiveTab('week');
                  }}
                  onAddDayClick={(d) => {
                    setCurrentDate(d);
                    setActiveTab('today');
                  }}
                  isPremium={isPremium}
                />
              )}
              {activeTab === 'today' && (
                <MealPlanTodayView
                  date={currentDate}
                  items={itemsByDate[formatLocalDateKey(currentDate)] || []}
                  onRemoveItem={handleRemoveItem}
                  onAddItemClick={setSearchTargetDate}
                  onViewDetails={handleViewDetails}
                />
              )}


              <DragOverlay>
                {activeDragItem ? (
                  <MealPlanRecipeCard item={activeDragItem} />
                ) : null}
              </DragOverlay>
            </DndContext>
          </div>

          {/* Search Panel Overlay */}
          {searchTargetDate && (
            <div className="absolute bottom-6 right-6 top-0 z-50 w-[400px] overflow-hidden rounded-3xl border border-line bg-white shadow-2xl dark:border-[#33415f] dark:bg-[#0f1623]">
              <div className="flex items-center justify-between border-b border-line px-4 py-3 dark:border-[#33415f]">
                <h3 className="text-[15px] font-bold text-ink dark:text-white">Thêm món ăn mới</h3>
                <button
                  onClick={() => setSearchTargetDate(null)}
                  className="rounded-full p-1.5 text-muted hover:bg-slate-100 hover:text-ink dark:hover:bg-[#1b2a46] dark:hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="h-[calc(100%-53px)]">
                <MealPlanRecipeSearch onSelect={handleAddRecipeSelect} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
