import React, { useState, useEffect, useRef } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { usersApi } from '../../services/users';

type SearchBarProps = {
  initialQuery: string;
  onSearch: (q: string) => void;
  onToggleFilters: () => void;
  isFilterOpen?: boolean;
  showFilters?: boolean;
  inputRef?: React.RefObject<HTMLInputElement>;
  /**
   * Type 1 (default – header / home):
   *   - If query is empty → blur the input, do NOT search, do NOT reload
   * Type 2 (allowEmptySearch – search page):
   *   - Always call onSearch regardless of query content
   */
  allowEmptySearch?: boolean;
};

export default function SearchBar({
  initialQuery,
  onSearch,
  onToggleFilters,
  isFilterOpen = false,
  showFilters = true,
  inputRef: externalInputRef,
  allowEmptySearch = false,
}: SearchBarProps) {
  const { t } = useTranslation();
  const { token } = useAuth();
  const [query, setQuery] = useState(initialQuery);
  const internalInputRef = useRef<HTMLInputElement>(null);
  const resolvedInputRef = externalInputRef ?? internalInputRef;

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();

    // Type 1: empty query → just blur, don't search
    if (!allowEmptySearch && !trimmed) {
      resolvedInputRef.current?.blur();
      return;
    }

    onSearch(query);
    if (token && trimmed.length >= 2) {
      usersApi.saveSearchHistory(trimmed, token).catch(console.error);
    }
  };

  const handleClear = () => {
    setQuery('');
    if (!allowEmptySearch) {
      // Type 1: clearing should just clear input, not trigger a search
      resolvedInputRef.current?.focus();
    } else {
      onSearch('');
    }
  };

  return (
    <div className="flex items-center gap-4 py-4 w-full justify-start">
      <form
        onSubmit={handleSubmit}
        className="flex-1 w-full max-w-3xl flex items-center bg-surface border border-line rounded-full h-14 px-4 shadow-sm focus-within:border-primary focus-within:shadow-md transition-all"
      >
        <button
          type="submit"
          aria-label={t('search.searchPlaceholder')}
          className="shrink-0 text-muted hover:text-primary transition-colors cursor-pointer"
        >
          <Search size={20} />
        </button>

        <input
          ref={resolvedInputRef}
          type="text"
          maxLength={100}
          placeholder={t('search.searchPlaceholder')}
          className="flex-1 bg-transparent border-none outline-none px-3 text-[16px] text-ink w-full"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        {query.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="p-1 text-muted hover:text-ink mr-1 shrink-0"
            aria-label={t('search.clearSearch')}
          >
            <X size={18} />
          </button>
        )}

        {showFilters && <div className="w-[1px] h-6 bg-line mx-2 shrink-0" />}

        {showFilters && (
          <button
            type="button"
            onClick={onToggleFilters}
            className={`p-2 transition-colors shrink-0 ${isFilterOpen ? 'text-primary' : 'text-ink hover:text-primary'
              }`}
            aria-label={t('search.filters')}
            aria-expanded={isFilterOpen}
          >
            <SlidersHorizontal size={20} />
          </button>
        )}
      </form>
    </div>
  );
}
