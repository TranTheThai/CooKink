import { useEffect, useRef, type Key, type ReactNode } from 'react';

type InfiniteListProps<TItem> = {
  items: TItem[];
  renderItem: (item: TItem, index: number) => ReactNode;
  getItemKey: (item: TItem, index: number) => Key;
  isInitialLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  error?: string | null;
  onRetry?: () => void;
  className?: string;
  listClassName?: string;
  autoLoadMore?: boolean;
  emptyState?: ReactNode;
  initialLoadingState?: ReactNode;
  loadingFooter?: ReactNode;
  errorState?: ReactNode;
  loadMoreLabel?: ReactNode;
};

const defaultPanelClassName =
  'rounded-[16px] border border-line bg-surface px-4 py-5 text-[14px] text-muted shadow-app dark:border-[#495a84] dark:bg-[#1b263b] dark:text-[#b7c7e6]';

function InfiniteList<TItem>({
  items,
  renderItem,
  getItemKey,
  isInitialLoading,
  isLoadingMore,
  hasMore,
  onLoadMore,
  error,
  onRetry,
  className = '',
  listClassName = 'grid gap-5',
  autoLoadMore = true,
  emptyState,
  initialLoadingState,
  loadingFooter,
  errorState,
  loadMoreLabel = 'Tải thêm',
}: InfiniteListProps<TItem>) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!autoLoadMore || !hasMore || isInitialLoading || isLoadingMore || error) return;
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          onLoadMore();
        }
      },
      { rootMargin: '360px 0px' },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [autoLoadMore, error, hasMore, isInitialLoading, isLoadingMore, onLoadMore]);

  if (isInitialLoading && items.length === 0) {
    return (
      <div className={className}>
        {initialLoadingState || <div className={defaultPanelClassName}>Đang tải dữ liệu...</div>}
      </div>
    );
  }

  if (error && items.length === 0) {
    return (
      <div className={className}>
        {errorState || (
          <div className="rounded-[16px] border border-red-200 bg-red-50 px-4 py-5 text-[14px] text-red-700 shadow-app dark:border-red-500/40 dark:bg-[rgba(127,29,29,0.35)] dark:text-red-200">
            <div>{error}</div>
            {onRetry ? (
              <button
                type="button"
                className="mt-3 inline-flex h-10 items-center rounded-[12px] border border-red-200 bg-white px-4 text-[13px] font-bold text-red-700 transition hover:bg-red-100 dark:border-red-400/50 dark:bg-transparent dark:text-red-100 dark:hover:bg-red-400/10"
                onClick={onRetry}
              >
                Thử lại
              </button>
            ) : null}
          </div>
        )}
      </div>
    );
  }

  if (items.length === 0) {
    return <div className={className}>{emptyState || <div className={defaultPanelClassName}>Không có dữ liệu.</div>}</div>;
  }

  return (
    <div className={className}>
      <div className={listClassName}>
        {items.map((item, index) => (
          <div key={getItemKey(item, index)}>{renderItem(item, index)}</div>
        ))}
      </div>

      <div ref={sentinelRef} className="h-px" aria-hidden="true" />

      <div className="mt-5 flex justify-center">
        {isLoadingMore ? (
          loadingFooter || (
            <div className="rounded-full border border-line bg-white px-4 py-2 text-[13px] font-semibold text-muted shadow-sm dark:border-[#495a84] dark:bg-[#1b263b] dark:text-[#b7c7e6]">
              Đang tải thêm...
            </div>
          )
        ) : error ? (
          <div className="flex flex-col items-center gap-2 text-center text-[13px] text-red-600 dark:text-red-200">
            <span>{error}</span>
            {onRetry ? (
              <button
                type="button"
                className="inline-flex h-9 items-center rounded-[12px] border border-red-200 bg-white px-4 font-bold text-red-700 transition hover:bg-red-100 dark:border-red-400/50 dark:bg-transparent dark:text-red-100 dark:hover:bg-red-400/10"
                onClick={onRetry}
              >
                Thử lại
              </button>
            ) : null}
          </div>
        ) : hasMore ? (
          <button
            type="button"
            className="inline-flex h-11 items-center rounded-[14px] border border-[#e5e8f6] bg-white px-5 text-[14px] font-bold text-[#4f46e5] shadow-[0_6px_14px_rgba(120,120,160,0.1)] transition hover:border-primary/30 hover:text-ink dark:border-[#5d6a94]/60 dark:bg-[#121b2f] dark:text-[#c6d4ff] dark:shadow-[0_8px_16px_rgba(2,6,23,0.48)] dark:hover:border-[#8da0da] dark:hover:text-[#d8e4ff]"
            onClick={onLoadMore}
          >
            {loadMoreLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export default InfiniteList;
