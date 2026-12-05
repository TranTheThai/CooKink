import React from 'react';
import { ChevronDown } from 'lucide-react';

type ChartDatum = {
  label: string;
  value: number;
};

type OverviewChartProps = {
  data: ChartDatum[];
  loading?: boolean;
};

const chartWidth = 620;
const chartHeight = 250;
const padding = { left: 48, right: 52, top: 34, bottom: 34 };

const OverviewChart: React.FC<OverviewChartProps> = ({ data, loading = false }) => {
  const maxValue = Math.max(...data.map((item) => item.value), 1);
  const plotWidth = chartWidth - padding.left - padding.right;
  const plotHeight = chartHeight - padding.top - padding.bottom;

  const points = data.map((item, index) => {
    const x =
      data.length <= 1
        ? padding.left + plotWidth / 2
        : padding.left + (plotWidth / (data.length - 1)) * index;
    const y = padding.top + plotHeight - (item.value / maxValue) * plotHeight;

    return { ...item, x, y };
  });

  const polylinePoints = points.map((point) => `${point.x},${point.y}`).join(' ');
  const areaPoints =
    points.length > 0
      ? `${padding.left},${chartHeight - padding.bottom} ${polylinePoints} ${
          chartWidth - padding.right
        },${chartHeight - padding.bottom}`
      : '';

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="m-0 text-lg font-bold text-slate-900">Tổng quan hoạt động</h2>
          <p className="m-0 mt-1 text-sm font-medium text-slate-500">
            Dựa trên số liệu hiện tại từ hệ thống CooKink.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 shadow-sm"
          >
            Dữ liệu hiện tại
            <ChevronDown size={16} />
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 shadow-sm"
          >
            Theo nhóm
            <ChevronDown size={16} />
          </button>
        </div>
      </div>

      <div className="mt-6 h-[270px] overflow-hidden rounded-2xl bg-slate-50 p-4">
        {loading ? (
          <div className="flex h-full items-end gap-4 px-4 pb-6">
            {[64, 112, 86, 144].map((height, index) => (
              <span
                key={index}
                className="block flex-1 animate-pulse rounded-t-2xl bg-slate-200"
                style={{ height }}
              />
            ))}
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="h-full w-full"
            role="img"
            aria-label="Biểu đồ tổng quan hoạt động"
          >
            <defs>
              <linearGradient id="activityLine" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#7C3AED" />
                <stop offset="100%" stopColor="#2563EB" />
              </linearGradient>
              <linearGradient id="activityArea" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
              </linearGradient>
            </defs>

            {[0, 0.25, 0.5, 0.75, 1].map((step) => {
              const y = padding.top + plotHeight * step;
              return (
                <line
                  key={step}
                  x1={padding.left}
                  x2={chartWidth - padding.right}
                  y1={y}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray="5 7"
                />
              );
            })}

            <polygon points={areaPoints} fill="url(#activityArea)" />
            <polyline
              points={polylinePoints}
              fill="none"
              stroke="url(#activityLine)"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="5"
            />

            {points.map((point) => (
              <g key={point.label}>
                <circle cx={point.x} cy={point.y} r="6" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="4" />
                <text
                  x={point.x}
                  y={point.y - 14}
                  textAnchor="middle"
                  className="fill-slate-700 text-[12px] font-bold"
                >
                  {point.value.toLocaleString('vi-VN')}
                </text>
                <text
                  x={point.x}
                  y="240"
                  textAnchor="middle"
                  className="fill-slate-500 text-[12px] font-semibold"
                >
                  {point.label}
                </text>
              </g>
            ))}
          </svg>
        )}
      </div>
    </section>
  );
};

export default OverviewChart;
