import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
  getRouteScrollKey,
  readRouteScrollPosition,
  rememberLastPostFeedRoute,
  saveRouteScrollPosition,
  type RouteScrollNavigationState,
  type RouteScrollPosition,
} from '../routeScroll';

const restoreRouteScrollPosition = (position: RouteScrollPosition) => {
  let timeoutId = 0;
  const startedAt = window.performance.now();

  const restore = () => {
    window.scrollTo({ top: position.top, left: position.left, behavior: 'auto' });

    const maxScrollTop = Math.max(
      document.documentElement.scrollHeight,
      document.body.scrollHeight,
    ) - window.innerHeight;
    const reachedTarget = Math.abs(window.scrollY - position.top) < 2;
    const targetIsReachable = maxScrollTop >= position.top;
    const timedOut = window.performance.now() - startedAt > 5000;

    if (reachedTarget || (targetIsReachable && window.performance.now() - startedAt > 120) || timedOut) {
      return;
    }

    timeoutId = window.setTimeout(restore, 50);
  };

  restore();

  return () => {
    window.clearTimeout(timeoutId);
  };
};

const RouteScrollToTop: React.FC = () => {
  const { pathname, search, state } = useLocation();
  const routeScrollKey = getRouteScrollKey(pathname, search);
  const previousRouteScrollKeyRef = useRef(routeScrollKey);
  const cancelRestoreRef = useRef<(() => void) | null>(null);
  const navigationState = (state ?? null) as RouteScrollNavigationState | null;

  useEffect(() => {
    if (!('scrollRestoration' in window.history)) return undefined;

    const previousScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';

    return () => {
      window.history.scrollRestoration = previousScrollRestoration;
    };
  }, []);

  useLayoutEffect(() => {
    return () => {
      saveRouteScrollPosition(routeScrollKey);
      rememberLastPostFeedRoute(routeScrollKey);
    };
  }, [routeScrollKey]);

  useLayoutEffect(() => {
    if (previousRouteScrollKeyRef.current === routeScrollKey) return;

    cancelRestoreRef.current?.();
    cancelRestoreRef.current = null;
    previousRouteScrollKeyRef.current = routeScrollKey;

    const restoreScrollKey = navigationState?.restoreScrollKey || routeScrollKey;
    const savedPosition = navigationState?.restoreScroll
      ? readRouteScrollPosition(restoreScrollKey)
      : null;

    if (savedPosition) {
      cancelRestoreRef.current = restoreRouteScrollPosition(savedPosition);
      return;
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [navigationState?.restoreScroll, navigationState?.restoreScrollKey, routeScrollKey]);

  return null;
};

export default RouteScrollToTop;
