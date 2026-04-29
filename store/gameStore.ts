'use client';

import { create } from 'zustand';
import { PlayerView, GameAction } from '@/lib/game-logic/types';
import { v4 as uuidv4 } from 'uuid';

interface GameStore {
  playerId: string;
  displayName: string;
  gameId: string | null;
  roomCode: string | null;
  view: PlayerView | null;
  error: string | null;
  loading: boolean;

  setDisplayName: (name: string) => void;
  createRoom: (name: string) => Promise<void>;
  joinRoom: (code: string, name: string) => Promise<void>;
  sendAction: (action: GameAction) => Promise<void>;
  fetchState: () => Promise<void>;
  setView: (view: PlayerView) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

function getOrCreatePlayerId(): string {
  if (typeof window === 'undefined') return uuidv4();
  let id = localStorage.getItem('cambio_player_id');
  if (!id) {
    id = uuidv4();
    localStorage.setItem('cambio_player_id', id);
  }
  return id;
}

export const useGameStore = create<GameStore>((set, get) => ({
  playerId: typeof window !== 'undefined' ? getOrCreatePlayerId() : '',
  displayName: '',
  gameId: null,
  roomCode: null,
  view: null,
  error: null,
  loading: false,

  setDisplayName: (name) => set({ displayName: name }),

  createRoom: async (name) => {
    set({ loading: true, error: null });
    try {
      const playerId = getOrCreatePlayerId();
      set({ playerId });
      const res = await fetch('/api/game/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, displayName: name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      set({ gameId: data.gameId, roomCode: data.roomCode, displayName: name, loading: false });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to create room';
      set({ error: message, loading: false });
    }
  },

  joinRoom: async (code, name) => {
    set({ loading: true, error: null });
    try {
      const playerId = getOrCreatePlayerId();
      set({ playerId });
      const res = await fetch('/api/game/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomCode: code, playerId, displayName: name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      set({ gameId: data.gameId, roomCode: data.roomCode, displayName: name, loading: false });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to join room';
      set({ error: message, loading: false });
    }
  },

  sendAction: async (action) => {
    const { gameId } = get();
    if (!gameId) return;
    try {
      const res = await fetch('/api/game/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await get().fetchState();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Action failed';
      set({ error: message });
    }
  },

  fetchState: async () => {
    const { gameId, playerId } = get();
    if (!gameId || !playerId) return;
    try {
      const res = await fetch(`/api/game/state?gameId=${gameId}&playerId=${playerId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      set({ view: data, error: null });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to fetch state';
      set({ error: message });
    }
  },

  setView: (view) => set({ view }),
  setError: (error) => set({ error }),

  reset: () => set({
    gameId: null,
    roomCode: null,
    view: null,
    error: null,
    loading: false,
  }),
}));
