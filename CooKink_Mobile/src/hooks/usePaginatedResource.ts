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

export type PaginationMeta = {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasMore?: boolean;
};

export type PaginatedResponse<TItem> =
  | TItem[]
  | {
      items?: TItem[];
      data?: TItem[] | PaginatedResponse<TItem>;
      pagination?: PaginationMeta;
      nextCursor?: string | null;
      hasMore?: boolean;
    };

export type PaginatedRequest<TParams extends Record<string, unknown>> = TParams & {
  page?: number;
  limit?: number;
  cursor?: string | null;
};

type UsePaginatedListOptions<TItem, TParams extends Record<string, unknown>> = {
  fetchPage: (request: PaginatedRequest<TParams>) => Promise<PaginatedResponse<TItem>>;
  params?: TParams;
  mode?: PaginationMode;
  limit?: number;
  initialPage?: number;
  enabled?: boolean;
  autoLoad?: boolean;
  resetKeys?: readonly unknown[];
  getItemId?: (item: TItem) => string | number | null | undefined;
};

type UsePaginatedListResult<TItem> = {
  items: TItem[];
  setItems: Dispatch<SetStateAction<TItem[]>>;
  loading: boolean;
  refreshing: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  page: number;
  cursor: string | null;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
  reset: () => Promise<void>;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const getErrorMessage = (error: unknown) => {
  if (isRecord(error)) {
    const message = error.message;
    if (typeof message === 'string' && message.trim()) return message;

    const response = error.response;
    if (isRecord(response)) {
      const data = response.data;
      if (isRecord(data) && typeof data.message === 'string' && data.message.trim()) {
        return data.message;
      }
    }
  }

  return 'Không thể tải dữ liệu. Vui lòng thử lại.';
};

const getItems = <TItem,>(response: PaginatedResponse<TItem>): TItem[] => {
  if (Array.isArray(response)) return response;
  if (!isRecord(response)) return [];

  if (Array.isArray(response.items)) return response.items as TItem[];
  if (Array.isArray(response.data)) return response.data as TItem[];

  if (isRecord(response.data)) {
    return getItems(response.data as PaginatedResponse<TItem>);
  }

  return [];
};

const getPagination = <TItem,>(response: PaginatedResponse<TItem>): PaginationMeta | undefined => {
  if (Array.isArray(response) || !isRecord(response)) return undefined;
  if (isRecord(response.pagination)) return response.pagination;
  if (isRecord(response.data)) return getPagination(response.data as PaginatedResponse<TItem>);
  return undefined;
};

const getNextCursor = <TItem,>(response: PaginatedResponse<TItem>) => {
  if (Array.isArray(response) || !isRecord(response)) return null;
  if (typeof response.nextCursor === 'string' && response.nextCursor.trim()) return response.nextCursor;
  if (isRecord(response.data)) return getNextCursor(response.data as PaginatedResponse<TItem>);
  return null;
};

const getHasMore = <TItem,>({
  response,
  mode,
  loadedCount,
  limit,
  page,
}: {
  response: PaginatedResponse<TItem>;
  mode: PaginationMode;
  loadedCount: number;
  limit: number;
  page: number;
}) => {
  if (Array.isArray(response)) return response.length >= limit;
  if (!isRecord(response)) return false;

  if (typeof response.hasMore === 'boolean') return response.hasMore;

  const pagination = getPagination(response);
  if (typeof pagination?.hasMore === 'boolean') return pagination.hasMore;

  if (mode === 'cursor') return Boolean(getNextCursor(response));

  const totalPages = Number(pagination?.totalPages);
  if (Number.isFinite(totalPages)) return page < totalPages;

  const total = Number(pagination?.total);
  if (Number.isFinite(total)) return loadedCount < total;

  return getItems(response).length >= limit;
};

const mergeUniqueItems = <TItem,>(
  currentItems: TItem[],
  nextItems: TItem[],
  getItemId?: (item: TItem) => string | number | null | undefined,
) => {
  if (!getItemId) return [...currentItems, ...nextItems];

  const seen = new Set(
    currentItems
      .map(getItemId)
      .filter((id): id is string | number => id !== null && id !== undefined),
  );

  return [
    ...currentItems,
    ...nextItems.filter((item) => {
      const id = getItemId(item);
      if (id === null || id === undefined) return true;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    }),
  ];
};

const getResetKey = (values: readonly unknown[]) =>
  values
    .map((value) => {
      if (value === null || value === undefined) return '';
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
      }
      return JSON.stringify(value);
    })
    .join('|');

export function usePaginatedResource<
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
}: UsePaginatedListOptions<TItem, TParams>): UsePaginatedListResult<TItem> {
  const [items, setItems] = useState<TItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(initialPage - 1);
  const [cursor, setCursor] = useState<string | null>(null);

  const paramsRef = useRef<TParams>((params || {}) as TParams);
  const itemsRef = useRef<TItem[]>([]);
  const getItemIdRef = useRef(getItemId);
  const pageRef = useRef(initialPage - 1);
  const cursorRef = useRef<string | null>(null);
  const hasMoreRef = useRef(true);
  const mountedRef = useRef(false);
  const requestingRef = useRef(false);
  const requestIdRef = useRef(0);
  const fetchPageRef = useRef(fetchPage);
  const resetKey = useMemo(() => getResetKey(resetKeys), [resetKeys]);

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
    fetchPageRef.current = fetchPage;
  }, [fetchPage]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  const runLoad = useCallback(
    async (kind: 'initial' | 'refresh' | 'more') => {
      if (!enabled) return;
      if (requestingRef.current) return;
      if (kind === 'more' && !hasMoreRef.current) return;

      const shouldReset = kind !== 'more';
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      requestingRef.current = true;

      if (kind === 'initial') setLoading(true);
      if (kind === 'refresh') setRefreshing(true);
      if (kind === 'more') setLoadingMore(true);
      setError(null);

      const nextPage = shouldReset ? initialPage : pageRef.current + 1;
      const request = {
        ...paramsRef.current,
        limit,
        ...(mode === 'cursor'
          ? { cursor: shouldReset ? '' : cursorRef.current || '' }
          : { page: nextPage }),
      } as PaginatedRequest<TParams>;

      try {
        const response = await fetchPageRef.current(request);
        if (!mountedRef.current || requestId !== requestIdRef.current) return;

        const responseItems = getItems(response);
        const nextItems = shouldReset
          ? responseItems
          : mergeUniqueItems(itemsRef.current, responseItems, getItemIdRef.current);
        const nextCursor = getNextCursor(response);
        const nextHasMore = getHasMore({
          response,
          mode,
          loadedCount: nextItems.length,
          limit,
          page: nextPage,
        });

        setItems(nextItems);
        itemsRef.current = nextItems;
        setPage(nextPage);
        pageRef.current = nextPage;
        setCursor(nextCursor);
        cursorRef.current = nextCursor;
        setHasMore(nextHasMore);
        hasMoreRef.current = nextHasMore;
      } catch (caughtError) {
        if (!mountedRef.current || requestId !== requestIdRef.current) return;
        setError(getErrorMessage(caughtError));
      } finally {
        if (mountedRef.current && requestId === requestIdRef.current) {
          requestingRef.current = false;
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [enabled, initialPage, limit, mode],
  );

  const reset = useCallback(async () => {
    requestIdRef.current += 1;
    requestingRef.current = false;
    pageRef.current = initialPage - 1;
    cursorRef.current = null;
    hasMoreRef.current = true;
    itemsRef.current = [];
    setItems([]);
    setPage(initialPage - 1);
    setCursor(null);
    setHasMore(true);
    setError(null);

    if (autoLoad) {
      await runLoad('initial');
    }
  }, [autoLoad, initialPage, runLoad]);

  const refresh = useCallback(() => runLoad('refresh'), [runLoad]);
  const loadMore = useCallback(() => runLoad('more'), [runLoad]);

  useEffect(() => {
    void reset();
  }, [reset, resetKey]);

  return useMemo(
    () => ({
      items,
      setItems,
      loading,
      refreshing,
      loadingMore,
      error,
      hasMore,
      page,
      cursor,
      refresh,
      loadMore,
      reset,
    }),
    [
      cursor,
      error,
      hasMore,
      items,
      loadMore,
      loading,
      loadingMore,
      page,
      refresh,
      refreshing,
      reset,
    ],
  );
}

export default usePaginatedResource;
