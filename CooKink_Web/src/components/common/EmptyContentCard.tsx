import type { ReactNode } from 'react';
import { Sparkles } from 'lucide-react';

type EmptyContentCardProps = {
  icon: ReactNode;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
  minHeightClassName?: string;
};

export default function EmptyContentCard({
  icon,
  title,
  description,
  actions,
  className = '',
  minHeightClassName = 'min-h-[420px]',
}: EmptyContentCardProps) {
  return (
    <div className={className}>
      <section
        className={`flex ${minHeightClassName} w-full flex-col items-center justify-center rounded-[18px] border border-[#deddf1] bg-surface px-6 py-12 text-center shadow-[0_18px_44px_rgba(96,92,174,0.08)] dark:border-[#38425f] dark:bg-[#111827] sm:px-10 lg:px-14`}
      >
        <div className="relative mx-auto mb-5 flex h-[88px] w-[88px] items-center justify-center rounded-full bg-[#f1efff] text-[#6d5cff] dark:bg-[rgba(109,92,255,0.18)] dark:text-[#b8adff]">
          <Sparkles
            size={12}
            className="absolute left-[-18px] top-6 text-[#a99dff]"
            strokeWidth={2.4}
          />
          <Sparkles
            size={12}
            className="absolute right-[-18px] top-6 text-[#a99dff]"
            strokeWidth={2.4}
          />
          {icon}
        </div>

        <h3 className="text-[18px] font-extrabold leading-tight text-ink">{title}</h3>
        {description ? (
          <p className="mx-auto mt-4 max-w-[390px] text-[14px] font-medium leading-6 text-muted">
            {description}
          </p>
        ) : null}

        {actions ? (
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {actions}
          </div>
        ) : null}
      </section>
    </div>
  );
}
