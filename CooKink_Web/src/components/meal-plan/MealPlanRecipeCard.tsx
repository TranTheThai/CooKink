import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, MoreVertical, Clock, ExternalLink, Trash2 } from 'lucide-react';
import type { MealPlanItem } from '../../types/mealPlan';

type MealPlanRecipeCardProps = {
  item: MealPlanItem;
  onRemove?: (itemId: string) => void;
  onViewDetails?: (recipeId: string) => void;
  variant?: 'week' | 'today';
};

export default function MealPlanRecipeCard({ item, onRemove, onViewDetails, variant = 'week' }: MealPlanRecipeCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item._id,
    data: {
      type: 'RecipeCard',
      item,
    },
  });

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});

  useEffect(() => {
    if (menuOpen && menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect();
      setDropdownStyle({
        top: rect.bottom + 4,
        left: rect.right - 192, // w-48 = 192px
      });
    }
    
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        // Also need to check if click is inside the portal
        const dropdownElement = document.getElementById('recipe-card-dropdown');
        if (dropdownElement && dropdownElement.contains(event.target as Node)) {
          return;
        }
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      // Optional: close on scroll
      window.addEventListener('scroll', () => setMenuOpen(false), true);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', () => setMenuOpen(false), true);
    };
  }, [menuOpen]);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const { recipe } = item;

  const isTodayVariant = variant === 'today';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative flex shrink-0 items-center gap-3 rounded-2xl bg-white shadow-sm ring-1 ring-slate-100 transition-shadow hover:shadow-md dark:bg-[#1a2333] dark:ring-[#2a364d] ${
        isDragging ? 'z-50 shadow-xl ring-violet-200 dark:ring-violet-500/50' : ''
      } ${isTodayVariant ? 'w-full p-4' : 'w-80 p-3 pr-4'}`}
    >
      <div
        {...attributes}
        {...listeners}
        className="flex h-full cursor-grab flex-col justify-center px-1 text-slate-300 hover:text-slate-500 active:cursor-grabbing dark:text-slate-600 dark:hover:text-slate-400"
      >
        <GripVertical size={18} />
      </div>

      <div 
        className="flex min-w-0 flex-1 items-center gap-3 cursor-pointer"
        onClick={() => onViewDetails?.(recipe._id)}
      >
        <div className={`shrink-0 overflow-hidden rounded-xl ${isTodayVariant ? 'h-24 w-24' : 'h-16 w-16'}`}>
          <img
            src={recipe.coverImage}
            alt={recipe.title}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <h4 className={`truncate font-bold text-ink dark:text-white ${isTodayVariant ? 'text-[17px] mb-1' : 'text-[15px]'}`}>
            {recipe.title}
          </h4>
          <div className={`flex items-center gap-1.5 font-medium text-slate-500 dark:text-slate-400 ${isTodayVariant ? 'text-[14px]' : 'mt-1 text-[13px]'}`}>
            <Clock size={isTodayVariant ? 16 : 14} />
            <span>{recipe.cookingTime} phút</span>
          </div>
        </div>
      </div>

      <div className="relative" ref={menuRef}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen(!menuOpen);
          }}
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-ink dark:hover:bg-[#23314a] dark:hover:text-white"
        >
          <MoreVertical size={18} />
        </button>

        {menuOpen && createPortal(
          <div 
            id="recipe-card-dropdown"
            style={dropdownStyle}
            className="fixed z-[9999] w-48 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-xl dark:border-[#33415f] dark:bg-[#0f1623]"
          >
            {onViewDetails && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(false);
                  onViewDetails(recipe._id);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[14px] font-medium text-ink transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-[#1b2a46]"
              >
                <ExternalLink size={16} />
                Xem chi tiết công thức
              </button>
            )}
            {onRemove && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(false);
                  onRemove(item._id);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[14px] font-medium text-red-500 transition hover:bg-red-50 dark:hover:bg-red-500/10"
              >
                <Trash2 size={16} />
                Xóa khỏi lịch trình
              </button>
            )}
          </div>,
          document.body
        )}
      </div>
    </div>
  );
}
