import React from 'react';

type UserSkeletonProps = {
  className?: string;
};

export default function UserSkeleton({ className = '' }: UserSkeletonProps) {
  return (
    <div
      className={`flex items-center justify-between rounded-[16px] border border-[#f1f5f9] bg-white p-3 dark:border-[#1e293b] dark:bg-[#0f172a] sm:p-4 ${className}`}
    >
      <div className="flex flex-1 items-center gap-3 min-w-0">
        <div className="h-[46px] w-[46px] shrink-0 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
        <div className="flex flex-col gap-2 min-w-0 flex-1">
          <div className="h-3.5 w-32 animate-pulse rounded-full bg-[#cbd5e1] dark:bg-[#475569] motion-reduce:animate-none"></div>
          <div className="h-2.5 w-24 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
        </div>
      </div>
      <div className="ml-3 shrink-0">
        <div className="h-8 w-20 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none sm:w-24"></div>
      </div>
    </div>
  );
}
