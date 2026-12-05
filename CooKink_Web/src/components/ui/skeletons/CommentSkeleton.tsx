import React from 'react';

type CommentSkeletonProps = {
  className?: string;
};

export default function CommentSkeleton({ className = '' }: CommentSkeletonProps) {
  return (
    <div className={`flex gap-3 py-3 ${className}`}>
      <div className="mt-1 h-9 w-9 shrink-0 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
      <div className="flex-1 space-y-2">
        <div className="inline-block rounded-[16px] bg-[#f1f5f9] px-4 py-3 dark:bg-[#1e293b] min-w-[200px]">
          <div className="mb-2 h-3 w-24 animate-pulse rounded-full bg-[#cbd5e1] dark:bg-[#475569] motion-reduce:animate-none"></div>
          <div className="space-y-2">
            <div className="h-2.5 w-full animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
            <div className="h-2.5 w-4/5 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
          </div>
        </div>
        <div className="flex gap-4 px-2">
          <div className="h-2.5 w-12 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
          <div className="h-2.5 w-12 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
        </div>
      </div>
    </div>
  );
}
