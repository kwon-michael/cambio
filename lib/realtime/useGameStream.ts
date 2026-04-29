'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useGameStore } from '@/store/gameStore';

export function useGameStream() {
  const gameId = useGameStore(s => s.gameId);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchState = useCallback(() => {
    useGameStore.getState().fetchState();
  }, []);

  useEffect(() => {
    if (!gameId) return;

    fetchState();

    intervalRef.current = setInterval(fetchState, 1500);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [gameId, fetchState]);
}
