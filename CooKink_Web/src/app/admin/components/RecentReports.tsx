import React from 'react';
import { FileBarChart2 } from 'lucide-react';

type RecentReport = {
  title: string;
  description?: string;
  time: string;
};

type RecentReportsProps = {
  reports: RecentReport[];
  loading?: boolean;
};

const RecentReports: React.FC<RecentReportsProps> = ({ reports, loading = false }) => {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="m-0 text-lg font-bold text-slate-900">Báo cáo gần đây</h2>

      <div className="mt-5 space-y-4">
        {loading ? (
          [0, 1, 2].map((item) => (
            <div key={item} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
              <span className="h-10 w-10 shrink-0 animate-pulse rounded-2xl bg-slate-200" />
              <span className="min-w-0 flex-1">
                <span className="block h-4 w-4/5 animate-pulse rounded bg-slate-200" />
                <span className="mt-2 block h-3 w-1/2 animate-pulse rounded bg-slate-200" />
              </span>
            </div>
          ))
        ) : reports.length === 0 ? (
          <div className="rounded-2xl bg-slate-50 p-4 text-sm font-semibold text-slate-500">
            Chưa có báo cáo đang chờ xử lý.
          </div>
        ) : (
          reports.map((report) => (
            <article key={`${report.title}-${report.time}`} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white text-violet-600 shadow-sm">
                <FileBarChart2 size={18} />
              </div>
              <div className="min-w-0">
                <p className="m-0 truncate text-sm font-bold text-slate-900">{report.title}</p>
                {report.description ? (
                  <p className="m-0 mt-1 truncate text-xs font-semibold text-slate-500">
                    {report.description}
                  </p>
                ) : null}
                <p className="m-0 mt-1 text-xs font-semibold text-slate-500">{report.time}</p>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
};

export default RecentReports;
