import React from 'react';

type RatingSkeletonProps = {
  className?: string;
};

export default function RatingSkeleton({ className = '' }: RatingSkeletonProps) {
  return (
    <div
      className={`rounded-[16px] border border-[#f1f5f9] bg-[#fafbfc] p-4 dark:border-[#1e293b] dark:bg-[#0f172a] sm:p-5 ${className}`}
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
          <div className="flex flex-col gap-2">
            <div className="h-3.5 w-24 animate-pulse rounded-full bg-[#cbd5e1] dark:bg-[#475569] motion-reduce:animate-none"></div>
            <div className="h-2.5 w-16 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
          </div>
        </div>
        <div className="flex gap-1">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-4 w-4 animate-pulse rounded-sm bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"
            ></div>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3 w-full animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
        <div className="h-3 w-3/4 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
      </div>
    </div>
  );
}
