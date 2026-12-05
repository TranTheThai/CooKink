import React, { useState, useEffect } from 'react';
import { Search as SearchIcon, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { listRecipes, type RecipeListItem } from '../../services/recipes';

type MealPlanRecipeSearchProps = {
  onSelect: (recipe: RecipeListItem) => void;
};

export default function MealPlanRecipeSearch({ onSelect }: MealPlanRecipeSearchProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [results, setResults] = useState<RecipeListItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query);
    }, 500);
    return () => clearTimeout(handler);
  }, [query]);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      return;
    }

    let isMounted = true;
    const fetchResults = async () => {
      setLoading(true);
      try {
        const res = await listRecipes({ search: debouncedQuery, limit: 10, page: 1 });
        if (isMounted) {
          setResults(res.data || res.items || []);
        }
      } catch (error) {
        console.error('Failed to search recipes', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void fetchResults();
    return () => {
      isMounted = false;
    };
  }, [debouncedQuery]);

  return (
    <div className="flex h-full flex-col bg-white dark:bg-[#0f1623]">
      <div className="relative p-4">
        <div className="relative flex items-center">
          <SearchIcon className="absolute left-3 text-slate-400" size={18} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('mealPlan.searchPlaceholder', 'Tìm kiếm công thức...')}
            className="h-10 w-full rounded-xl border border-line bg-surface pl-10 pr-4 text-[15px] text-ink outline-none transition focus:border-[#6f63ff] dark:border-[#33415f] dark:bg-surface-dark dark:text-white"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {loading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="animate-spin text-slate-400" size={24} />
          </div>
        ) : results.length > 0 ? (
          <div className="flex flex-col gap-3">
            {results.map((recipe) => (
              <div
                key={recipe._id}
                className="flex items-center gap-3 rounded-2xl border border-line p-2 transition hover:border-[#6f63ff] hover:bg-[#f6f8ff] dark:border-[#33415f] dark:hover:bg-[#1b2a46]"
              >
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                  <img
                    src={recipe.coverImageUrl}
                    alt={recipe.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-[14px] font-bold text-ink dark:text-white">
                    {recipe.title}
                  </h4>
                  <p className="truncate text-[12px] text-slate-500 dark:text-slate-400">
                    {recipe.author?.displayName || recipe.author?.name || ''}
                  </p>
                </div>
                <button
                  onClick={() => onSelect(recipe)}
                  className="rounded-lg bg-[#f5f7ff] px-3 py-1.5 text-[13px] font-bold text-[#5d6de0] transition hover:bg-[#6f63ff] hover:text-white dark:bg-[#1b2a46] dark:text-[#b8c9ff] dark:hover:bg-[#6f63ff] dark:hover:text-white"
                >
                  {t('mealPlan.addButton', 'Thêm')}
                </button>
              </div>
            ))}
          </div>
        ) : debouncedQuery.trim() ? (
          <div className="flex h-32 flex-col items-center justify-center text-center">
            <p className="text-slate-500 dark:text-slate-400">
              {t('mealPlan.searchEmpty', 'Không tìm thấy công thức nào')}
            </p>
          </div>
        ) : (
          <div className="flex h-32 flex-col items-center justify-center text-center">
            <p className="text-slate-500 dark:text-slate-400">
              {t('mealPlan.searchPrompt', 'Gõ từ khoá để tìm công thức')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
