type Listener = (gameId: string, data: unknown) => void;

class GameEventEmitter {
  private listeners = new Map<string, Set<Listener>>();

  subscribe(gameId: string, listener: Listener): () => void {
    if (!this.listeners.has(gameId)) {
      this.listeners.set(gameId, new Set());
    }
    this.listeners.get(gameId)!.add(listener);

    return () => {
      const set = this.listeners.get(gameId);
      if (set) {
        set.delete(listener);
        if (set.size === 0) this.listeners.delete(gameId);
      }
    };
  }

  emit(gameId: string, data: unknown) {
    const set = this.listeners.get(gameId);
    if (set) {
      for (const listener of set) {
        listener(gameId, data);
      }
    }
  }
}

export const gameEvents = new GameEventEmitter();
