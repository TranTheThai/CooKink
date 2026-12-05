import React, { useEffect, useState } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { useToast } from '../../../context/ToastContext';

export type FilterOption = {
  value: string;
  label: string;
};

export type FilterConfig = {
  key: string;
  label: string;
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  isUnsupported?: boolean; // If true, selection will trigger a toast and reset value
};

export type AdminFilterBarProps = {
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  searchPlaceholder?: string;
  hideSearch?: boolean;
  filters?: FilterConfig[];
  onReset: () => void;
  disabled?: boolean;
};

const AdminFilterBar: React.FC<AdminFilterBarProps> = ({
  searchQuery = '',
  onSearchChange,
  searchPlaceholder = 'Tìm kiếm...',
  hideSearch = false,
  filters = [],
  onReset,
  disabled = false,
}) => {
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const { showToast } = useToast();

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    if (!onSearchChange) return;
    const timer = setTimeout(() => {
      if (localSearch !== searchQuery) {
        onSearchChange(localSearch);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [localSearch, searchQuery, onSearchChange]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
      {!hideSearch && (
        <div className="flex-1 w-full max-w-md">
          <label className="relative block">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              disabled={disabled}
              placeholder={searchPlaceholder}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100 disabled:opacity-60"
            />
          </label>
        </div>
      )}

      <div className={`flex flex-wrap items-center gap-3 ${hideSearch ? 'w-full justify-between' : ''}`}>
        <div className="flex flex-wrap items-center gap-3">
          {filters.map((filter) => (
            <div key={filter.key} className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 hidden md:inline-block">{filter.label}</span>
              <select
                value={filter.value}
                onChange={(e) => {
                  if (filter.isUnsupported && e.target.value !== '') {
                    showToast({
                      title: 'Bộ lọc này chưa được hỗ trợ',
                      message: 'Tính năng lọc này đang được phát triển.',
                      variant: 'info'
                    });
                    return;
                  }
                  filter.onChange(e.target.value);
                }}
                disabled={disabled}
                className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium outline-none transition focus:border-violet-300 focus:bg-white disabled:opacity-60"
              >
                <option value="">Tất cả</option>
                {filter.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        
        <button
          onClick={onReset}
          disabled={disabled}
          type="button"
          className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 ml-auto"
        >
          <RotateCcw size={16} />
          <span className="hidden sm:inline">Làm mới</span>
        </button>
      </div>
    </div>
  );
};

export default AdminFilterBar;
