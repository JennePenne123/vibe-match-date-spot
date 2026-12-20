import { useState, useEffect, useCallback, useRef } from 'react';
import { isReallyOffline, probeConnection } from '@/lib/connectivity';

interface OnlineStatus {
  isOnline: boolean;
  wasOffline: boolean;
  lastOnlineTime: number | null;
}

const CHECK_WHEN_ONLINE_MS = 30000;
const CHECK_WHEN_OFFLINE_MS = 5000;

const isVisible = () =>
  typeof document === 'undefined' || document.visibilityState === 'visible';

export function useOnlineStatus(): OnlineStatus {
  // Start optimistic: the first check corrects it, and a stale browser flag
  // after screen lock must not show the banner.
  const [isOnline, setIsOnline] = useState(true);
  const [wasOffline, setWasOffline] = useState(false);
  const [lastOnlineTime, setLastOnlineTime] = useState<number | null>(null);
  const onlineRef = useRef(true);
  const checkingRef = useRef(false);

  const goOnline = useCallback(() => {
    if (onlineRef.current) return;
    onlineRef.current = true;
    setIsOnline(true);
    setLastOnlineTime(Date.now());
  }, []);

  const goOffline = useCallback(() => {
    if (!onlineRef.current) return;
    onlineRef.current = false;
    setIsOnline(false);
    setWasOffline(true);
  }, []);

  const check = useCallback(async () => {
    // A hidden or locked page gets its requests suspended; that is not "offline".
    if (checkingRef.current || !isVisible()) return;
    checkingRef.current = true;
    try {
      if (onlineRef.current) {
        const offline = await isReallyOffline(() => probeConnection());
        if (offline && isVisible()) goOffline();
      } else if (await probeConnection()) {
        goOnline();
      }
    } finally {
      checkingRef.current = false;
    }
  }, [goOnline, goOffline]);

  useEffect(() => {
    const recheck = () => {
      void check();
    };
    const onVisibility = () => {
      if (isVisible()) recheck();
    };

    // The browser's own events are only a hint to look again, never the verdict.
    window.addEventListener('online', recheck);
    window.addEventListener('offline', recheck);
    window.addEventListener('pageshow', recheck);
    document.addEventListener('visibilitychange', onVisibility);

    if (typeof navigator !== 'undefined' && !navigator.onLine) recheck();

    const interval = setInterval(
      recheck,
      isOnline ? CHECK_WHEN_ONLINE_MS : CHECK_WHEN_OFFLINE_MS,
    );

    return () => {
      window.removeEventListener('online', recheck);
      window.removeEventListener('offline', recheck);
      window.removeEventListener('pageshow', recheck);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(interval);
    };
  }, [check, isOnline]);

  return { isOnline, wasOffline, lastOnlineTime };
}
