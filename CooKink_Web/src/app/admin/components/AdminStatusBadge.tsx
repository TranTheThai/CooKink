import React from 'react';

type AdminStatusBadgeProps = {
  status: string;
};

const toneByStatus: Record<string, string> = {
  active: 'border-[#bfe8cf] bg-[#e8f7ee] text-[#12653d] dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200',
  admin: 'border-[#cfd8ff] bg-[#edf1ff] text-[#294fb0] dark:border-blue-400/30 dark:bg-blue-400/10 dark:text-blue-200',
  approved: 'border-[#bfe8cf] bg-[#e8f7ee] text-[#12653d] dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200',
  blocked: 'border-[#f7caca] bg-[#feeceb] text-[#a92b2b] dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-200',
  pending: 'border-[#f1d391] bg-[#fff7e6] text-[#8e6700] dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200',
  rejected: 'border-[#f7caca] bg-[#feeceb] text-[#a92b2b] dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-200',
  hidden: 'border-[#dfd8fd] bg-[#f2efff] text-[#633aff] dark:border-violet-400/30 dark:bg-violet-400/10 dark:text-violet-200',
  deleted: 'border-[#f7caca] bg-[#feeceb] text-[#a92b2b] dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-200',
  reported: 'border-[#f5c1c1] bg-[#fff0f0] text-[#aa3535] dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-200',
  resolved: 'border-[#c8ddff] bg-[#e6f1ff] text-[#1f4fbf] dark:border-blue-400/30 dark:bg-blue-400/10 dark:text-blue-200',
  user: 'border-[#d9dee8] bg-[#f3f5f9] text-[#3b4a63] dark:border-slate-500/40 dark:bg-slate-700/50 dark:text-slate-200',
};

const normalizeStatus = (value: string) => value.trim().toLowerCase();

const toDisplayText = (value: string) =>
  value
    .trim()
    .split('_')
    .filter(Boolean)
    .map((segment) => segment[0].toUpperCase() + segment.slice(1))
    .join(' ');

const AdminStatusBadge: React.FC<AdminStatusBadgeProps> = ({ status }) => {
  const normalized = normalizeStatus(status);
  const tone =
    toneByStatus[normalized] ||
    'border-[#d9dee8] bg-[rgba(58,78,113,0.12)] text-[#32476b] dark:border-slate-500/40 dark:bg-slate-700/50 dark:text-slate-200';

  return (
    <span
      className={`inline-flex min-w-[72px] justify-center rounded-md border px-2.5 py-1 text-[12px] font-bold ${tone}`}
    >
      {toDisplayText(normalized)}
    </span>
  );
};

export default AdminStatusBadge;
