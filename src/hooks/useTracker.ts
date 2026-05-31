import { useEffect } from 'react';
import { listen } from '@tauri-apps/api/event';
import { useAppStore } from '../stores/appStore';
import type { SessionChangedPayload, IdlePayload } from '../lib/types';

/**
 * Hook to listen for real-time tracker events from the Rust backend
 */
export function useTracker() {
  const { setCurrentSession, setIdle, triggerRefresh } = useAppStore();

  useEffect(() => {
    const unlistenSession = listen<SessionChangedPayload>('session-changed', (event) => {
      const { app_name, category } = event.payload;
      setCurrentSession(app_name, category);
      // Trigger dashboard refresh when session changes
      triggerRefresh();
    });

    const unlistenIdle = listen<IdlePayload>('idle-state-changed', (event) => {
      const { is_idle } = event.payload;
      setIdle(is_idle);
      if (!is_idle) {
        triggerRefresh();
      }
    });

    return () => {
      unlistenSession.then((fn) => fn());
      unlistenIdle.then((fn) => fn());
    };
  }, [setCurrentSession, setIdle, triggerRefresh]);
}
