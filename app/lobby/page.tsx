'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useGameStore } from '@/store/gameStore';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';

interface GameResult {
  id: string;
  date: string;
  players: { name: string; score: number }[];
  winner: string;
  rounds: number;
}

export default function LobbyPage() {
  const router = useRouter();
  const { createRoom, joinRoom, loading, error } = useGameStore();
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [mode, setMode] = useState<'menu' | 'create' | 'join'>('menu');
  const [history, setHistory] = useState<GameResult[]>([]);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('cambio_game_history') || '[]');
      setHistory(stored.slice(0, 10));
    } catch {}
  }, []);

  const handleCreate = async () => {
    if (!name.trim()) return;
    await createRoom(name.trim());
    router.push('/game');
  };

  const handleJoin = async () => {
    if (!name.trim() || !roomCode.trim()) return;
    await joinRoom(roomCode.trim().toUpperCase(), name.trim());
    router.push('/game');
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center relative overflow-hidden">
      <div className="absolute top-[-30%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[400px] h-[400px] rounded-full bg-violet-600/8 blur-[100px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-sm px-6 relative z-10"
      >
        <div className="text-center mb-12">
          <h1 className="text-5xl font-black text-white tracking-tighter">cambio</h1>
          <p className="text-zinc-500 mt-1.5 text-sm tracking-wide">multiplayer card game</p>
        </div>

        <AnimatePresence mode="wait">
          {mode === 'menu' && (
            <motion.div
              key="menu"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-3"
            >
              <button
                onClick={() => setMode('create')}
                className="w-full h-14 rounded-2xl glass-strong text-white font-semibold text-base hover:bg-white/10 transition-all duration-200 active:scale-[0.98]"
              >
                Create Room
              </button>
              <button
                onClick={() => setMode('join')}
                className="w-full h-14 rounded-2xl glass text-zinc-300 font-medium text-base hover:bg-white/8 transition-all duration-200 active:scale-[0.98]"
              >
                Join Room
              </button>
            </motion.div>
          )}

          {mode === 'create' && (
            <motion.div
              key="create"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-5"
            >
              <div>
                <label className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2 block">Your Name</label>
                <input
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  maxLength={20}
                  autoFocus
                  className="w-full h-12 px-4 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
                  onKeyDown={e => e.key === 'Enter' && handleCreate()}
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setMode('menu')}
                  className="h-12 px-5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-all text-sm font-medium"
                >
                  Back
                </button>
                <Button
                  className="flex-1 h-12 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-base transition-all"
                  onClick={handleCreate}
                  disabled={loading || !name.trim()}
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Creating...
                    </span>
                  ) : 'Create Room'}
                </Button>
              </div>
            </motion.div>
          )}

          {mode === 'join' && (
            <motion.div
              key="join"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-5"
            >
              <div>
                <label className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2 block">Your Name</label>
                <input
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  maxLength={20}
                  autoFocus
                  className="w-full h-12 px-4 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2 block">Room Code</label>
                <input
                  type="text"
                  placeholder="XXXX"
                  value={roomCode}
                  onChange={e => setRoomCode(e.target.value.toUpperCase())}
                  maxLength={4}
                  className="w-full h-14 px-4 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all uppercase tracking-[0.5em] text-center text-2xl font-mono"
                  onKeyDown={e => e.key === 'Enter' && handleJoin()}
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setMode('menu')}
                  className="h-12 px-5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-all text-sm font-medium"
                >
                  Back
                </button>
                <Button
                  className="flex-1 h-12 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-base transition-all"
                  onClick={handleJoin}
                  disabled={loading || !name.trim() || !roomCode.trim()}
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Joining...
                    </span>
                  ) : 'Join Room'}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-red-400 text-sm text-center mt-4 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5"
          >
            {error}
          </motion.p>
        )}

        {/* Game history */}
        {history.length > 0 && mode === 'menu' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-10"
          >
            <h3 className="text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-3">Recent Games</h3>
            <div className="space-y-2">
              {history.map((game, i) => (
                <div
                  key={game.id + i}
                  className="glass rounded-xl px-4 py-3 flex items-center justify-between"
                >
                  <div>
                    <div className="text-sm font-medium text-zinc-300">
                      <span className="text-amber-400">{game.winner}</span> won
                    </div>
                    <div className="text-[10px] text-zinc-600 mt-0.5">
                      {game.players.length} players &middot; {game.rounds} round{game.rounds !== 1 ? 's' : ''} &middot; {new Date(game.date).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-zinc-500 font-mono">
                      {game.players.slice(0, 3).map(p => `${p.name}: ${p.score}`).join(', ')}
                      {game.players.length > 3 && '...'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
