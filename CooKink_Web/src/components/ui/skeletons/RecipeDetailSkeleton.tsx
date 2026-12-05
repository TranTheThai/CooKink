import React from 'react';

export default function RecipeDetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1200px] animate-pulse pb-16">
      {/* Cover Image */}
      <div className="h-[240px] w-full rounded-[24px] bg-[#e2e8f0] dark:bg-[#1e293b] sm:h-[320px] md:h-[400px]"></div>

      <div className="mt-6 flex flex-col gap-8 md:flex-row">
        {/* Main Content Column */}
        <div className="flex-1 space-y-6">
          {/* Header Info */}
          <div className="space-y-4">
            <div className="h-8 w-3/4 rounded-full bg-[#cbd5e1] dark:bg-[#334155]"></div>
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 shrink-0 rounded-full bg-[#e2e8f0] dark:bg-[#1e293b]"></div>
              <div className="h-4 w-32 rounded-full bg-[#e2e8f0] dark:bg-[#1e293b]"></div>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="flex gap-4">
            <div className="h-10 w-24 rounded-[12px] bg-[#e2e8f0] dark:bg-[#1e293b]"></div>
            <div className="h-10 w-24 rounded-[12px] bg-[#e2e8f0] dark:bg-[#1e293b]"></div>
            <div className="h-10 w-24 rounded-[12px] bg-[#e2e8f0] dark:bg-[#1e293b]"></div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <div className="h-4 w-full rounded-full bg-[#e2e8f0] dark:bg-[#1e293b]"></div>
            <div className="h-4 w-5/6 rounded-full bg-[#e2e8f0] dark:bg-[#1e293b]"></div>
            <div className="h-4 w-4/5 rounded-full bg-[#e2e8f0] dark:bg-[#1e293b]"></div>
          </div>
        </div>

        {/* Sidebar / Ingredients Column */}
        <div className="w-full shrink-0 space-y-6 md:w-[320px] lg:w-[360px]">
          <div className="rounded-[20px] bg-[#fafbfc] p-6 dark:bg-[#0f172a]">
            <div className="mb-4 h-6 w-32 rounded-full bg-[#e2e8f0] dark:bg-[#1e293b]"></div>
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="h-4 w-2/3 rounded-full bg-[#e2e8f0] dark:bg-[#1e293b]"></div>
                  <div className="h-4 w-12 rounded-full bg-[#e2e8f0] dark:bg-[#1e293b]"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
