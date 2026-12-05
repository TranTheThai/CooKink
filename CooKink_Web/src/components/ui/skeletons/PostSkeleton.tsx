import React from 'react';

type PostSkeletonProps = {
  className?: string;
  hideOnMobile?: boolean;
};

export default function PostSkeleton({ className = '', hideOnMobile = false }: PostSkeletonProps) {
  return (
    <div
      className={`w-full rounded-[16px] border border-[#f1f5f9] bg-[#fafbfc] p-4 dark:border-[#1e293b] dark:bg-[#0f172a] sm:p-5 ${
        hideOnMobile ? 'hidden md:block' : ''
      } ${className}`}
    >
      {/* Header: Avatar and Name */}
      <div className="mb-4 flex items-center gap-3">
        <div className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
        <div className="flex flex-col gap-2.5">
          <div className="h-3.5 w-32 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
          <div className="h-2.5 w-20 animate-pulse rounded-full bg-[#f1f5f9] dark:bg-[#1e293b] motion-reduce:animate-none"></div>
        </div>
      </div>

      {/* Content: text lines */}
      <div className="mb-4 space-y-3">
        <div className="h-3 w-full animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
        <div className="h-3 w-5/6 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
      </div>

      {/* Content: Image placeholder */}
      <div className="mb-4 h-[220px] w-full animate-pulse rounded-[14px] bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none sm:h-[260px]"></div>

      {/* Actions: Pills */}
      <div className="flex items-center gap-3 pt-1">
        <div className="h-9 w-[72px] animate-pulse rounded-[12px] bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
        <div className="h-9 w-[72px] animate-pulse rounded-[12px] bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
        <div className="h-9 w-[72px] animate-pulse rounded-[12px] bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
      </div>
    </div>
  );
}
