import React from 'react';
import { ChefHat } from 'lucide-react';
import PostSkeleton from '../ui/skeletons/PostSkeleton';

export default function FeedLoadingState() {
  return (
    <div className="flex w-full flex-col items-center justify-center rounded-[18px] border border-[#e5e8f6] bg-white px-4 py-8 shadow-[0_8px_20px_rgba(120,120,160,0.06)] dark:border-[#2f3b58] dark:bg-[#121b2f] dark:shadow-[0_16px_36px_rgba(2,8,23,0.3)] sm:px-6 sm:py-10">
      {/* Header section with Icon and text */}
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-4 grid h-[56px] w-[56px] place-items-center rounded-[16px] bg-gradient-to-tr from-[#ebe8ff] to-[#f4f2ff] text-[#5b4ff7] shadow-sm dark:from-[#1b2541] dark:to-[#222e4c] dark:text-[#8ba3f8]">
          <ChefHat size={28} strokeWidth={1.5} />
        </div>
        <h3 className="mb-1.5 text-[17px] font-bold text-[#1e293b] dark:text-[#e2e8f0] sm:text-[19px]">
          Đang tải món ngon cho bạn...
        </h3>
        <p className="text-[14px] text-[#64748b] dark:text-[#94a3b8]">
          Vui lòng chờ một chút
        </p>
      </div>

      <div className="w-full space-y-6">
        {[1, 2].map((key) => (
          <PostSkeleton key={key} hideOnMobile={key === 2} />
        ))}
      </div>
    </div>
  );
}
