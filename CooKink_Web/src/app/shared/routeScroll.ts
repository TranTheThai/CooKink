export type RouteScrollNavigationState = {
  restoreScroll?: boolean;
  restoreScrollKey?: string;
};

export type RouteScrollPosition = {
  top: number;
  left: number;
};

const ROUTE_SCROLL_STORAGE_PREFIX = 'cookink-route-scroll:';
const LAST_POST_FEED_ROUTE_STORAGE_KEY = 'cookink-last-post-feed-route';

export const DEFAULT_POST_FEED_ROUTE_KEY = '/?tab=explore';

export const getRouteScrollKey = (pathname: string, search: string) => `${pathname}${search}`;

const canUseSessionStorage = () => {
  if (typeof window === 'undefined') return false;

  try {
    return Boolean(window.sessionStorage);
  } catch {
    return false;
  }
};

const getRouteScrollStorageKey = (routeScrollKey: string) =>
  `${ROUTE_SCROLL_STORAGE_PREFIX}${routeScrollKey}`;

const toFiniteScrollNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
};

export const saveRouteScrollPosition = (
  routeScrollKey: string,
  position: RouteScrollPosition = {
    top: typeof window === 'undefined' ? 0 : window.scrollY,
    left: typeof window === 'undefined' ? 0 : window.scrollX,
  },
) => {
  if (!routeScrollKey || !canUseSessionStorage()) return;

  try {
    window.sessionStorage.setItem(
      getRouteScrollStorageKey(routeScrollKey),
      JSON.stringify({
        top: Math.max(0, position.top),
        left: Math.max(0, position.left),
      }),
    );
  } catch {
    // Session storage can be blocked; route navigation should still work.
  }
};

export const readRouteScrollPosition = (routeScrollKey: string): RouteScrollPosition | null => {
  if (!routeScrollKey || !canUseSessionStorage()) return null;

  try {
    const rawValue = window.sessionStorage.getItem(getRouteScrollStorageKey(routeScrollKey));
    if (!rawValue) return null;

    const parsed = JSON.parse(rawValue) as Partial<RouteScrollPosition>;
    return {
      top: toFiniteScrollNumber(parsed.top),
      left: toFiniteScrollNumber(parsed.left),
    };
  } catch {
    return null;
  }
};

export const isPostFeedRouteKey = (routeScrollKey: string) => {
  try {
    const url = new URL(routeScrollKey, 'https://cookink.local');
    return url.pathname === '/' && url.searchParams.get('tab') === 'explore';
  } catch {
    return false;
  }
};

export const rememberLastPostFeedRoute = (routeScrollKey: string) => {
  if (!isPostFeedRouteKey(routeScrollKey) || !canUseSessionStorage()) return;

  try {
    window.sessionStorage.setItem(LAST_POST_FEED_ROUTE_STORAGE_KEY, routeScrollKey);
  } catch {
    // Ignore storage failures; breadcrumb can fall back to the default feed route.
  }
};

export const readLastPostFeedRoute = () => {
  if (!canUseSessionStorage()) return '';

  try {
    const routeScrollKey = window.sessionStorage.getItem(LAST_POST_FEED_ROUTE_STORAGE_KEY) || '';
    return isPostFeedRouteKey(routeScrollKey) ? routeScrollKey : '';
  } catch {
    return '';
  }
};
