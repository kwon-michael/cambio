'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useGameStore } from '@/store/gameStore';
import { GameBoard } from '@/components/game/GameBoard';

export default function GamePage() {
  const router = useRouter();
  const gameId = useGameStore(s => s.gameId);

  useEffect(() => {
    if (!gameId) {
      router.replace('/lobby');
    }
  }, [gameId, router]);

  if (!gameId) return null;

  return <GameBoard />;
}
