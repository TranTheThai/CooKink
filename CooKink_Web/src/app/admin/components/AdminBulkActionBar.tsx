import React from 'react';

export type AdminBulkAction = {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'danger' | 'warning' | 'default';
};

export type AdminBulkActionBarProps = {
  selectedCount: number;
  onClearSelection: () => void;
  actions: AdminBulkAction[];
};

const AdminBulkActionBar: React.FC<AdminBulkActionBarProps> = ({
  selectedCount,
  onClearSelection,
  actions,
}) => {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 lg:left-[calc(50%+118px)] flex items-center gap-4 rounded-full bg-slate-900 px-6 py-3 shadow-xl ring-1 ring-white/10 animate-in slide-in-from-bottom-8">
      <div className="flex items-center gap-3 border-r border-slate-700 pr-4">
        <span className="flex h-6 min-w-[24px] items-center justify-center rounded-full bg-violet-500 px-2 text-xs font-bold text-white">
          {selectedCount}
        </span>
        <span className="text-sm font-medium text-slate-200">đã chọn</span>
        <button
          onClick={onClearSelection}
          className="text-xs font-semibold text-slate-400 hover:text-white underline decoration-slate-600 underline-offset-4"
        >
          Bỏ chọn
        </button>
      </div>
      
      <div className="flex items-center gap-2">
        {actions.map((action, idx) => {
          let colorClass = 'bg-slate-800 text-slate-200 hover:bg-slate-700';
          
          if (action.variant === 'danger') {
            colorClass = 'bg-red-500/20 text-red-400 hover:bg-red-500/30';
          } else if (action.variant === 'warning') {
            colorClass = 'bg-orange-500/20 text-orange-400 hover:bg-orange-500/30';
          } else if (action.variant === 'primary') {
            colorClass = 'bg-violet-600 text-white hover:bg-violet-500';
          }

          return (
            <button
              key={idx}
              onClick={action.onClick}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${colorClass}`}
            >
              {action.icon}
              {action.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default AdminBulkActionBar;
