import { useEffect, useRef, useState } from 'react';

interface WakeLockSentinelLike {
  released?: boolean;
  release(): Promise<void>;
  addEventListener?(type: 'release', listener: () => void): void;
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request(type: 'screen'): Promise<WakeLockSentinelLike>;
  };
}

export interface WakeLockState {
  isSupported: boolean;
  isActive: boolean;
}

/**
 * Manages the Screen Wake Lock API while playback is active, with graceful
 * feature detection and automatic re-acquisition on tab visibility return.
 */
export function useWakeLock(enabled: boolean, isPlaying: boolean): WakeLockState {
  const isSupported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  const [isActive, setIsActive] = useState(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    if (!isSupported) return;

    let cancelled = false;
    const nav = navigator as unknown as NavigatorWithWakeLock;

    const release = async () => {
      const sentinel = sentinelRef.current;
      sentinelRef.current = null;
      setIsActive(false);
      if (sentinel) {
        try {
          await sentinel.release();
        } catch {
          // Sentinel may already be released by browser
        }
      }
    };

    const request = async () => {
      if (!enabled || !isPlaying || cancelled || document.visibilityState !== 'visible') {
        return;
      }
      if (sentinelRef.current && !sentinelRef.current.released) {
        return;
      }
      try {
        const sentinel = await nav.wakeLock?.request('screen');
        if (!sentinel) return;
        if (cancelled) {
          await sentinel.release();
          return;
        }
        sentinelRef.current = sentinel;
        setIsActive(true);
        sentinel.addEventListener?.('release', () => {
          if (sentinelRef.current === sentinel) {
            sentinelRef.current = null;
            setIsActive(false);
          }
        });
      } catch {
        setIsActive(false);
      }
    };

    if (enabled && isPlaying) {
      void request();
    } else {
      void release();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && enabled && isPlaying) {
        void request();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void release();
    };
  }, [enabled, isPlaying, isSupported]);

  return { isSupported, isActive };
}
