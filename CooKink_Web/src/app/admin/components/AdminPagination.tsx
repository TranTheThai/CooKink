import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

export type AdminPaginationProps = {
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: number[];
  disabled?: boolean;
};

const AdminPagination: React.FC<AdminPaginationProps> = ({
  page,
  totalPages,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
  disabled = false,
}) => {
  if (totalPages <= 1) return null; // Hide pagination if only 1 page

  const handlePageChange = (newPage: number) => {
    if (disabled) return;
    const clampedPage = Math.max(1, Math.min(newPage, totalPages));
    if (clampedPage !== page) {
      onPageChange(clampedPage);
    }
  };

  const renderPageNumbers = () => {
    const pages: React.ReactNode[] = [];
    const maxVisiblePages = 5;
    
    let startPage = Math.max(1, page - Math.floor(maxVisiblePages / 2));
    const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    if (startPage > 1) {
      pages.push(
        <button key="1" disabled={disabled} onClick={() => handlePageChange(1)} className={`grid h-8 min-w-[32px] place-items-center rounded-md text-sm font-medium transition-colors ${page === 1 ? 'bg-violet-600 text-white' : 'text-slate-600 hover:bg-slate-100 disabled:opacity-50'}`}>1</button>
      );
      if (startPage > 2) {
        pages.push(<span key="ellipsis-1" className="px-1 text-slate-400">...</span>);
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          disabled={disabled}
          onClick={() => handlePageChange(i)}
          className={`grid h-8 min-w-[32px] place-items-center rounded-md px-1 text-sm font-medium transition-colors ${
            page === i
              ? 'bg-violet-600 text-white shadow-sm shadow-violet-200'
              : 'text-slate-600 hover:bg-slate-100 disabled:opacity-50'
          }`}
        >
          {i}
        </button>
      );
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        pages.push(<span key="ellipsis-2" className="px-1 text-slate-400">...</span>);
      }
      pages.push(
        <button key={totalPages} disabled={disabled} onClick={() => handlePageChange(totalPages)} className={`grid h-8 min-w-[32px] place-items-center rounded-md text-sm font-medium transition-colors ${page === totalPages ? 'bg-violet-600 text-white' : 'text-slate-600 hover:bg-slate-100 disabled:opacity-50'}`}>{totalPages}</button>
      );
    }

    return pages;
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-3">
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1 || disabled}
          onClick={() => handlePageChange(1)}
          className="grid h-8 w-8 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <ChevronsLeft size={16} />
        </button>
        <button
          type="button"
          disabled={page <= 1 || disabled}
          onClick={() => handlePageChange(page - 1)}
          className="grid h-8 w-8 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <ChevronLeft size={16} />
        </button>

        <div className="mx-1 flex items-center gap-1">{renderPageNumbers()}</div>

        <button
          type="button"
          disabled={page >= totalPages || disabled}
          onClick={() => handlePageChange(page + 1)}
          className="grid h-8 w-8 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <ChevronRight size={16} />
        </button>
        <button
          type="button"
          disabled={page >= totalPages || disabled}
          onClick={() => handlePageChange(totalPages)}
          className="grid h-8 w-8 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <ChevronsRight size={16} />
        </button>
      </div>

      <div className="flex items-center gap-2 text-sm text-slate-600">
        <span>Hiển thị</span>
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          disabled={disabled}
          className="h-8 rounded-md border border-slate-200 bg-white px-2 py-1 text-sm font-medium outline-none transition focus:border-violet-400 disabled:opacity-50"
        >
          {pageSizeOptions.map((size) => (
            <option key={size} value={size}>
              {size} / trang
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default AdminPagination;
