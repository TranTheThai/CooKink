import React from 'react';

type RecipeSkeletonProps = {
  className?: string;
};

export default function RecipeSkeleton({ className = '' }: RecipeSkeletonProps) {
  return (
    <div
      className={`overflow-hidden rounded-[16px] border border-[#f1f5f9] bg-[#fafbfc] dark:border-[#1e293b] dark:bg-[#0f172a] ${className}`}
    >
      {/* Cover Image */}
      <div className="aspect-[4/3] w-full animate-pulse bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>

      {/* Content Area */}
      <div className="flex flex-col gap-3 p-4">
        {/* Title */}
        <div className="h-5 w-3/4 animate-pulse rounded-full bg-[#cbd5e1] dark:bg-[#475569] motion-reduce:animate-none"></div>

        {/* Author / Stats line */}
        <div className="h-4 w-1/2 animate-pulse rounded-full bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>

        {/* Bottom Details */}
        <div className="mt-2 h-8 w-full animate-pulse rounded-lg bg-[#e2e8f0] dark:bg-[#334155] motion-reduce:animate-none"></div>
      </div>
    </div>
  );
}
