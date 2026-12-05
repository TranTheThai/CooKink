import React from 'react';
import { BookOpen, ChefHat } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export type FeedTabKey = 'explore' | 'recipes';

type FeedTabsProps = {
  activeTab: FeedTabKey;
  onTabChange: (nextTab: FeedTabKey) => void;
};

const tabs = [
  { key: 'explore', labelKey: 'feed.tab.explore', icon: <BookOpen size={22} /> },
  { key: 'recipes', labelKey: 'feed.tab.recipes', icon: <ChefHat size={22} /> },
] as const;

const FeedTabs: React.FC<FeedTabsProps> = ({ activeTab, onTabChange }) => {
  const { t } = useTranslation();

  return (
    <div className="flex w-full justify-center">
      <div className="relative grid w-full min-w-[280px] max-w-[430px] grid-cols-2 gap-1 rounded-full border border-[#ececf5] bg-white p-1.5 shadow-[0_12px_24px_rgba(120,120,160,0.14)] dark:border-[#6574a4]/65 dark:bg-[#111a2d]/95 dark:shadow-[0_16px_32px_rgba(2,6,23,0.55)] sm:min-w-[360px]">
        <span
          className="absolute top-1.5 h-[calc(100%-12px)] w-[calc(50%-6px)] rounded-full bg-gradient-to-r from-[#3ba4ff] to-[#6c63ff] shadow-[0_10px_18px_rgba(108,99,255,0.28)] transition-[left] duration-200 dark:shadow-[0_14px_24px_rgba(59,130,246,0.35)]"
          style={{ left: activeTab === 'explore' ? '6px' : '50%' }}
        />
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              className={`relative z-10 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-[16px] font-bold transition-colors ${
                isActive ? 'text-white' : 'text-[#6b7280] dark:text-[#a4b2d3] dark:hover:text-[#dbe8ff]'
              }`}
              onClick={() => onTabChange(tab.key)}
              aria-pressed={isActive}
            >
              {tab.icon}
              {t(tab.labelKey)}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default FeedTabs;
