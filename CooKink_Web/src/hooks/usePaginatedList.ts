import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';

export type PaginationMode = 'page' | 'cursor';

export type PagePaginationMeta = {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasMore?: boolean;
};

export type PaginatedListResponse<TItem> =
  | TItem[]
  | {
      items?: TItem[];
      data?: TItem[];
      pagination?: PagePaginationMeta;
      nextCursor?: string | null;
      hasMore?: boolean;
    };

export type PaginatedListRequest<TParams extends Record<string, unknown>> = TParams & {
  page?: number;
  limit?: number;
  cursor?: string | null;
  signal?: AbortSignal;
};

export type PaginatedListSnapshot<TItem> = {
  items: TItem[];
  page: number;
  nextCursor: string | null;
  hasMore: boolean;
};

type UsePaginatedListOptions<TItem, TParams extends Record<string, unknown>> = {
  fetchPage: (request: PaginatedListRequest<TParams>) => Promise<PaginatedListResponse<TItem>>;
  params?: TParams;
  mode?: PaginationMode;
  limit?: number;
  initialPage?: number;
  enabled?: boolean;
  autoLoad?: boolean;
  resetKeys?: readonly unknown[];
  getItemId?: (item: TItem) => string | number | null | undefined;
  initialSnapshot?: PaginatedListSnapshot<TItem> | null;
};

type UsePaginatedListResult<TItem> = {
  items: TItem[];
  setItems: Dispatch<SetStateAction<TItem[]>>;
  isInitialLoading: boolean;
  isLoadingMore: boolean;
  isRefreshing: boolean;
  isLoading: boolean;
  error: string | null;
  hasMore: boolean;
  page: number;
  nextCursor: string | null;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
  reset: () => Promise<void>;
};

const toErrorMessage = (error: unknown) => {
  if (error && typeof error === 'object') {
    const maybeAxios = error as {
      response?: { data?: { message?: unknown } };
      message?: unknown;
    };
    const responseMessage = maybeAxios.response?.data?.message;
    if (typeof responseMessage === 'string' && responseMessage.trim()) return responseMessage;
    if (typeof maybeAxios.message === 'string' && maybeAxios.message.trim()) {
      return maybeAxios.message;
    }
  }

  return 'Không thể tải dữ liệu. Vui lòng thử lại.';
};

const isAbortError = (error: unknown) => {
  if (!error || typeof error !== 'object') return false;
  const maybeAbort = error as { name?: unknown; code?: unknown; message?: unknown };
  return (
    maybeAbort.name === 'AbortError' ||
    maybeAbort.name === 'CanceledError' ||
    maybeAbort.code === 'ERR_CANCELED' ||
    maybeAbort.message === 'canceled'
  );
};

const getResponseItems = <TItem,>(response: PaginatedListResponse<TItem>): TItem[] => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response.items)) return response.items;
  if (Array.isArray(response.data)) return response.data;
  return [];
};

const getResponseHasMore = <TItem,>({
  response,
  mode,
  loadedCount,
  limit,
  page,
}: {
  response: PaginatedListResponse<TItem>;
  mode: PaginationMode;
  loadedCount: number;
  limit: number;
  page: number;
}) => {
  if (Array.isArray(response)) return response.length >= limit;

  if (typeof response.hasMore === 'boolean') return response.hasMore;
  if (typeof response.pagination?.hasMore === 'boolean') return response.pagination.hasMore;

  if (mode === 'cursor') {
    return Boolean(response.nextCursor);
  }

  const totalPages = Number(response.pagination?.totalPages);
  if (Number.isFinite(totalPages)) return page < totalPages;

  const total = Number(response.pagination?.total);
  if (Number.isFinite(total)) return loadedCount < total;

  return getResponseItems(response).length >= limit;
};

const getResponseCursor = <TItem,>(response: PaginatedListResponse<TItem>) => {
  if (Array.isArray(response)) return null;
  return response.nextCursor || null;
};

const mergeUniqueItems = <TItem,>(
  currentItems: TItem[],
  nextItems: TItem[],
  getItemId?: (item: TItem) => string | number | null | undefined,
) => {
  if (!getItemId) return [...currentItems, ...nextItems];

  const seen = new Set(currentItems.map(getItemId).filter((id): id is string | number => id !== null && id !== undefined));
  const uniqueNext = nextItems.filter((item) => {
    const id = getItemId(item);
    if (id === null || id === undefined) return true;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  return [...currentItems, ...uniqueNext];
};

export const usePaginatedList = <
  TItem,
  TParams extends Record<string, unknown> = Record<string, unknown>,
>({
  fetchPage,
  params,
  mode = 'page',
  limit = 20,
  initialPage = 1,
  enabled = true,
  autoLoad = true,
  resetKeys = [],
  getItemId,
  initialSnapshot,
}: UsePaginatedListOptions<TItem, TParams>): UsePaginatedListResult<TItem> => {
  const hasInitialSnapshot = Boolean(initialSnapshot?.items?.length);
  const [items, setItems] = useState<TItem[]>(() => initialSnapshot?.items || []);
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(() => initialSnapshot?.hasMore ?? true);
  const [page, setPage] = useState(() => initialSnapshot?.page ?? initialPage - 1);
  const [nextCursor, setNextCursor] = useState<string | null>(() => initialSnapshot?.nextCursor ?? null);

  const paramsRef = useRef<TParams>((params || {}) as TParams);
  const itemsRef = useRef<TItem[]>(initialSnapshot?.items || []);
  const getItemIdRef = useRef(getItemId);
  const pageRef = useRef(initialSnapshot?.page ?? initialPage - 1);
  const cursorRef = useRef<string | null>(initialSnapshot?.nextCursor ?? null);
  const hasMoreRef = useRef(initialSnapshot?.hasMore ?? true);
  const shouldSkipInitialResetRef = useRef(hasInitialSnapshot);
  const isRequestingRef = useRef(false);
  const requestIdRef = useRef(0);
  const mountedRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    paramsRef.current = (params || {}) as TParams;
  }, [params]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    getItemIdRef.current = getItemId;
  }, [getItemId]);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    };
  }, []);

  const runLoad = useCallback(
    async (kind: 'initial' | 'more' | 'refresh') => {
      if (!enabled) return;
      if (isRequestingRef.current) return;
      if (kind === 'more' && !hasMoreRef.current) return;

      const resetList = kind !== 'more';
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      isRequestingRef.current = true;
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      if (kind === 'more') {
        setIsLoadingMore(true);
      } else if (kind === 'refresh') {
        setIsRefreshing(true);
      } else {
        setIsInitialLoading(true);
      }
      setError(null);

      const nextPage = resetList ? initialPage : pageRef.current + 1;
      const request = {
        ...paramsRef.current,
        limit,
        signal: abortController.signal,
        ...(mode === 'cursor'
          ? { cursor: resetList ? '' : cursorRef.current || '' }
          : { page: nextPage }),
      } as PaginatedListRequest<TParams>;

      try {
        const response = await fetchPage(request);

        if (!mountedRef.current || requestId !== requestIdRef.current) return;

        const responseItems = getResponseItems(response);
        const nextItems = resetList
          ? responseItems
          : mergeUniqueItems(itemsRef.current, responseItems, getItemIdRef.current);
        const resolvedCursor = getResponseCursor(response);
        const resolvedHasMore = getResponseHasMore({
          response,
          mode,
          loadedCount: nextItems.length,
          limit,
          page: nextPage,
        });

        setItems(nextItems);
        setHasMore(resolvedHasMore);
        hasMoreRef.current = resolvedHasMore;
        setPage(nextPage);
        pageRef.current = nextPage;
        setNextCursor(resolvedCursor);
        cursorRef.current = resolvedCursor;
      } catch (caughtError) {
        if (!mountedRef.current || requestId !== requestIdRef.current) return;
        if (isAbortError(caughtError)) return;
        setError(toErrorMessage(caughtError));
      } finally {
        if (mountedRef.current && requestId === requestIdRef.current) {
          isRequestingRef.current = false;
          if (abortControllerRef.current === abortController) {
            abortControllerRef.current = null;
          }
          setIsInitialLoading(false);
          setIsLoadingMore(false);
          setIsRefreshing(false);
        }
      }
    },
    [enabled, fetchPage, initialPage, limit, mode],
  );

  const reset = useCallback(async () => {
    requestIdRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    isRequestingRef.current = false;
    pageRef.current = initialPage - 1;
    cursorRef.current = null;
    hasMoreRef.current = true;
    setItems([]);
    setPage(initialPage - 1);
    setNextCursor(null);
    setHasMore(true);
    setError(null);
    setIsInitialLoading(false);
    setIsLoadingMore(false);
    setIsRefreshing(false);

    if (autoLoad) {
      await runLoad('initial');
    }
  }, [autoLoad, initialPage, runLoad]);

  const loadMore = useCallback(() => runLoad('more'), [runLoad]);
  const refresh = useCallback(() => runLoad('refresh'), [runLoad]);

  useEffect(() => {
    if (shouldSkipInitialResetRef.current) {
      shouldSkipInitialResetRef.current = false;
      return;
    }

    void reset();
  }, [reset, ...resetKeys]);

  const isLoading = isInitialLoading || isLoadingMore || isRefreshing;

  return useMemo(
    () => ({
      items,
      setItems,
      isInitialLoading,
      isLoadingMore,
      isRefreshing,
      isLoading,
      error,
      hasMore,
      page,
      nextCursor,
      loadMore,
      refresh,
      reset,
    }),
    [
      error,
      hasMore,
      isInitialLoading,
      isLoading,
      isLoadingMore,
      isRefreshing,
      items,
      loadMore,
      nextCursor,
      page,
      refresh,
      reset,
    ],
  );
};

export default usePaginatedList;
