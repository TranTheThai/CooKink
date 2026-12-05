import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';

type StatCardProps = {
  title: string;
  value: string;
  change: string;
  trend: 'up' | 'down' | 'neutral';
  tone?: 'positive' | 'negative' | 'neutral';
  icon: React.ReactNode;
  loading?: boolean;
};

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  change,
  trend,
  tone,
  icon,
  loading = false,
}) => {
  const isUp = trend === 'up';
  const trendTone = tone ?? (isUp ? 'positive' : 'negative');
  const toneClass =
    trendTone === 'positive'
      ? 'bg-emerald-50 text-emerald-600'
      : trendTone === 'negative'
        ? 'bg-rose-50 text-rose-600'
        : 'bg-slate-100 text-slate-500';

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-50 to-blue-50 text-violet-600">
          {icon}
        </div>
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${toneClass}`}>
          {trend === 'up' ? <TrendingUp size={13} /> : null}
          {trend === 'down' ? <TrendingDown size={13} /> : null}
          {loading ? 'Đang tải...' : change}
        </span>
      </div>

      <p className="m-0 mt-5 text-sm font-semibold text-slate-500">{title}</p>
      {loading ? (
        <span className="mt-3 block h-9 w-24 animate-pulse rounded-xl bg-slate-100" />
      ) : (
        <p className="m-0 mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
      )}
    </article>
  );
};

export default StatCard;
