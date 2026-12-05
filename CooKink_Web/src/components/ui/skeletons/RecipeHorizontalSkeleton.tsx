import React from 'react';

type RecipeHorizontalSkeletonProps = {
  className?: string;
};

export default function RecipeHorizontalSkeleton({
  className = '',
}: RecipeHorizontalSkeletonProps) {
  return (
    <div
      className={`overflow-hidden rounded-[24px] border border-[#edf1f7] bg-[#fafcff] dark:border-[#243149] dark:bg-[#101827] ${className}`}
    >
      <div className="flex items-stretch sm:h-[180px]">
        <div className="hidden h-full shrink-0 animate-pulse bg-[#dfe7f4] dark:bg-[#24344f] motion-reduce:animate-none sm:block sm:aspect-[4/3]" />

        <div className="flex min-h-[124px] min-w-0 flex-1 flex-col gap-2 p-3 sm:h-full sm:overflow-hidden sm:gap-2.5 sm:p-3.5 lg:p-4">
          <div className="h-4 w-28 animate-pulse rounded-full bg-[#d8e1ef] dark:bg-[#334155] motion-reduce:animate-none" />
          <div className="aspect-[4/3] animate-pulse rounded-[14px] bg-[#dfe7f4] dark:bg-[#24344f] motion-reduce:animate-none sm:hidden" />
          <div className="h-5 w-4/5 animate-pulse rounded-full bg-[#c8d4e6] dark:bg-[#475569] motion-reduce:animate-none" />
          <div className="h-3.5 w-full animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none" />
          <div className="h-3.5 w-2/3 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none" />

          <div className="flex flex-wrap gap-1.5">
            <div className="h-6 w-20 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none" />
            <div className="h-6 w-20 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none" />
            <div className="h-6 w-16 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none" />
          </div>

          <div className="mt-auto flex items-center gap-2.5">
            <div className="flex items-center gap-2.5">
              <div className="h-11 w-11 animate-pulse rounded-full bg-[#d8e1ef] dark:bg-[#334155] motion-reduce:animate-none" />
              <div className="space-y-2">
                <div className="h-3.5 w-24 animate-pulse rounded-full bg-[#d8e1ef] dark:bg-[#334155] motion-reduce:animate-none" />
                <div className="h-3 w-16 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
