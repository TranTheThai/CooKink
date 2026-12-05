import React, { useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import i18n from '../../../i18n';

export type AdminDataTableColumn<T> = {
  key: string;
  header: React.ReactNode;
  className?: string;
  render: (row: T) => React.ReactNode;
};

export type AdminDataTableProps<T> = {
  columns: Array<AdminDataTableColumn<T>>;
  rows: T[];
  keyExtractor: (row: T) => string;
  emptyMessage?: string;
  minWidth?: string;
  loading?: boolean;
  selectable?: boolean;
  selectedIds?: string[];
  onSelectionChange?: (selectedIds: string[]) => void;
  onRowClick?: (row: T) => void;
};

const AdminDataTable = <T,>({
  columns,
  rows,
  keyExtractor,
  emptyMessage = i18n.t('admin.common.noData'),
  minWidth = '680px',
  loading = false,
  selectable = false,
  selectedIds = [],
  onSelectionChange,
  onRowClick,
}: AdminDataTableProps<T>) => {
  const isAllSelected = useMemo(() => {
    if (rows.length === 0) return false;
    return rows.every((row) => selectedIds.includes(keyExtractor(row)));
  }, [rows, selectedIds, keyExtractor]);

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (!onSelectionChange) return;
    if (e.target.checked) {
      const newSelected = new Set(selectedIds);
      rows.forEach((row) => newSelected.add(keyExtractor(row)));
      onSelectionChange(Array.from(newSelected));
    } else {
      const newSelected = new Set(selectedIds);
      rows.forEach((row) => newSelected.delete(keyExtractor(row)));
      onSelectionChange(Array.from(newSelected));
    }
  };

  const handleSelectRow = (e: React.ChangeEvent<HTMLInputElement>, id: string) => {
    e.stopPropagation();
    if (!onSelectionChange) return;
    const newSelected = new Set(selectedIds);
    if (e.target.checked) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    onSelectionChange(Array.from(newSelected));
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse" style={{ minWidth }}>
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left">
              {selectable && (
                <th className="w-12 px-4 py-3 text-center">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={handleSelectAll}
                    disabled={loading || rows.length === 0}
                    className="h-4 w-4 cursor-pointer rounded border-slate-300 text-violet-600 focus:ring-violet-600"
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 ${column.className || ''}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 relative">
            {loading && rows.length === 0 ? (
              <tr>
                <td colSpan={selectable ? columns.length + 1 : columns.length} className="px-4 py-12">
                  <div className="flex flex-col items-center justify-center gap-3 text-slate-400">
                    <Loader2 className="animate-spin text-violet-500" size={32} />
                    <span className="text-sm font-medium">Đang tải dữ liệu...</span>
                  </div>
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  className="px-4 py-12 text-center text-sm font-medium text-slate-400"
                  colSpan={selectable ? columns.length + 1 : columns.length}
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const id = keyExtractor(row);
                const isSelected = selectedIds.includes(id);

                return (
                  <tr
                    key={id}
                    onClick={() => onRowClick && onRowClick(row)}
                    className={`transition-colors hover:bg-slate-50 ${onRowClick ? 'cursor-pointer' : ''} ${
                      isSelected ? 'bg-violet-50/50 hover:bg-violet-50' : ''
                    }`}
                  >
                    {selectable && (
                      <td className="w-12 px-4 py-3 text-center align-top pt-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => handleSelectRow(e, id)}
                          onClick={(e) => e.stopPropagation()}
                          className="h-4 w-4 cursor-pointer rounded border-slate-300 text-violet-600 focus:ring-violet-600"
                        />
                      </td>
                    )}
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={`px-4 py-3.5 text-sm text-slate-700 align-top ${column.className || ''}`}
                      >
                        {column.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        
        {loading && rows.length > 0 && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/50 backdrop-blur-[1px]">
            <Loader2 className="animate-spin text-violet-600" size={32} />
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDataTable;
