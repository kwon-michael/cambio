'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useGameStore } from '@/store/gameStore';
import { useGameStream } from '@/lib/realtime/useGameStream';
import { PlayerHand, OpponentHand } from './PlayerHand';
import { DrawArea } from './DrawArea';
import { ActionBar } from './ActionBar';
import { EffectDialog } from './EffectDialog';
import { ScoreSheet } from './ScoreSheet';
import { GameCard } from './GameCard';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { PlayerView, Card, PlayerViewData } from '@/lib/game-logic/types';

interface GameResult {
  id: string;
  date: string;
  players: { name: string; score: number }[];
  winner: string;
  rounds: number;
}

function saveGameResult(view: PlayerView) {
  try {
    const history: GameResult[] = JSON.parse(localStorage.getItem('cambio_game_history') || '[]');
    const sorted = [...view.players].sort((a, b) => (view.cumulativeScores[a.id] ?? 0) - (view.cumulativeScores[b.id] ?? 0));
    const result: GameResult = {
      id: view.id,
      date: new Date().toISOString(),
      players: sorted.map(p => ({ name: p.displayName, score: view.cumulativeScores[p.id] ?? 0 })),
      winner: sorted[0]?.displayName ?? '',
      rounds: view.round,
    };
    if (!history.some(h => h.id === result.id)) {
      history.unshift(result);
      if (history.length > 20) history.length = 20;
      localStorage.setItem('cambio_game_history', JSON.stringify(history));
    }
  } catch {}
}

export function GameBoard() {
  useGameStream();
  const router = useRouter();

  const { view, playerId, sendAction, error, setError, reset } = useGameStore();
  const [selectedCardIndex, setSelectedCardIndex] = useState<number | null>(null);
  const [blindSwapOwnIndex, setBlindSwapOwnIndex] = useState<number | null>(null);
  const [peekReady, setPeekReady] = useState(false);
  const [stackingTimeLeft, setStackingTimeLeft] = useState<number | null>(null);
  const [resultSaved, setResultSaved] = useState(false);

  useEffect(() => { if (view?.phase !== 'peek') setPeekReady(false); }, [view?.phase]);
  useEffect(() => { if (view?.turnState?.phase === 'start') setSelectedCardIndex(null); }, [view?.turnState?.phase]);

  // Stacking timer countdown
  useEffect(() => {
    if (!view?.stackingPhaseEnd) {
      setStackingTimeLeft(null);
      return;
    }
    const update = () => {
      const remaining = Math.max(0, (view.stackingPhaseEnd! - Date.now()) / 1000);
      setStackingTimeLeft(remaining > 0 ? remaining : null);
    };
    update();
    const interval = setInterval(update, 50);
    return () => clearInterval(interval);
  }, [view?.stackingPhaseEnd]);

  // Save game result when finished
  useEffect(() => {
    if (view?.phase === 'finished' && !resultSaved) {
      saveGameResult(view);
      setResultSaved(true);
    }
  }, [view?.phase, resultSaved, view]);

  const isStacking = stackingTimeLeft !== null && stackingTimeLeft > 0;
  const isMyTurn = view?.currentTurnPlayerId === playerId;
  const turnPhase = view?.turnState?.phase;
  const hasDrawn = turnPhase === 'drawn';
  const canDraw = isMyTurn && turnPhase === 'start' && !isStacking;
  const hasPendingEffect = !!view?.pendingEffect;
  const canStick = (isStacking || !isMyTurn) && (view?.phase === 'playing' || view?.phase === 'final_round') && (view?.discardPile?.length ?? 0) > 0;

  const act = sendAction;
  const handleDrawDeck = useCallback(() => act({ type: 'draw_deck', playerId }), [act, playerId]);
  const handleDiscard = useCallback(() => act({ type: 'discard_drawn', playerId }), [act, playerId]);
  const handleCambio = useCallback(() => act({ type: 'call_cambio', playerId }), [act, playerId]);
  const handleStick = useCallback((i: number) => act({ type: 'stick', playerId, handIndex: i }), [act, playerId]);
  const handleSkipEffect = useCallback(() => act({ type: 'skip_effect', playerId }), [act, playerId]);
  const handlePeekReady = useCallback(() => { act({ type: 'peek_ready', playerId }); setPeekReady(true); }, [act, playerId]);
  const handleStartGame = useCallback(() => act({ type: 'start_game', playerId }), [act, playerId]);
  const handlePeekSwapDecide = useCallback((doSwap: boolean) => act({ type: 'peek_swap_decide', playerId, doSwap }), [act, playerId]);

  const handleSwap = useCallback(() => {
    if (selectedCardIndex === null) return;
    act({ type: 'swap_card', playerId, handIndex: selectedCardIndex });
    setSelectedCardIndex(null);
  }, [act, playerId, selectedCardIndex]);

  const handleCardSelect = useCallback((index: number) => {
    if (!view) return;
    const pe = view.pendingEffect;
    if (pe?.type === 'peek_own' && pe.phase === 'select_own') { act({ type: 'peek_own_select', playerId, handIndex: index }); return; }
    if (pe?.type === 'peek_swap' && pe.phase === 'select_own') { act({ type: 'peek_swap_own_select', playerId, handIndex: index }); return; }
    if (pe?.type === 'blind_swap') { setBlindSwapOwnIndex(index); return; }
    if (canStick) { handleStick(index); return; }
    setSelectedCardIndex(prev => prev === index ? null : index);
  }, [view, canStick, playerId, act, handleStick]);

  const handleOpponentCardSelect = useCallback((targetPlayerId: string, index: number) => {
    if (!view) return;
    const pe = view.pendingEffect;
    if (pe?.type === 'peek_other' && pe.phase === 'select_other') { act({ type: 'peek_other_select', playerId, targetPlayerId, handIndex: index }); return; }
    if (pe?.type === 'peek_swap' && pe.phase === 'select_other') { act({ type: 'peek_swap_other_select', playerId, targetPlayerId, handIndex: index }); return; }
    if (pe?.type === 'blind_swap' && blindSwapOwnIndex !== null) {
      act({ type: 'blind_swap_select', playerId, ownIndex: blindSwapOwnIndex, targetPlayerId, targetIndex: index });
      setBlindSwapOwnIndex(null);
    }
  }, [view, playerId, act, blindSwapOwnIndex]);

  const handleBackToLobby = useCallback(() => {
    reset();
    setResultSaved(false);
    router.push('/lobby');
  }, [reset, router]);

  if (!view) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[#0a0a0f] gap-4">
        <div className="w-6 h-6 border-2 border-zinc-700 border-t-indigo-400 rounded-full animate-spin" />
        <span className="text-zinc-500 text-sm">Connecting to game...</span>
        {error && <div className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 px-4 py-2 rounded-xl max-w-xs text-center">{error}</div>}
        <button onClick={() => useGameStore.getState().fetchState()} className="text-xs text-zinc-500 hover:text-zinc-300 underline underline-offset-2">Retry</button>
      </div>
    );
  }

  const opponents = view.players.filter(p => p.id !== playerId);
  const effectNeedsOpponentSelect = view.pendingEffect?.type === 'peek_other' || view.pendingEffect?.type === 'blind_swap' || (view.pendingEffect?.type === 'peek_swap' && view.pendingEffect.phase === 'select_other');
  const effectNeedsOwnSelect = view.pendingEffect?.type === 'peek_own' || view.pendingEffect?.type === 'blind_swap' || (view.pendingEffect?.type === 'peek_swap' && view.pendingEffect.phase === 'select_own');

  return (
    <div className="flex flex-col h-full min-h-screen bg-[#0a0a0f] text-white relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-indigo-600/5 blur-[120px] rounded-full pointer-events-none" />

      {/* Top bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.04] relative z-10">
        <div className="flex items-center gap-3">
          <span className="text-sm font-black tracking-tighter text-zinc-400">cambio</span>
          <span className="text-xs font-mono text-zinc-600 bg-white/[0.03] px-2 py-0.5 rounded-md border border-white/[0.06]">{view.roomCode}</span>
          {view.round > 0 && <span className="text-[10px] text-zinc-600">Round {view.round}</span>}
        </div>
        <ScoreSheet view={view} />
      </div>

      {/* Turn banner */}
      {(view.phase === 'playing' || view.phase === 'final_round') && (
        <TurnBanner view={view} playerId={playerId} isStacking={isStacking} />
      )}

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mx-5 mt-2 py-2.5 px-4 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-center text-red-400 cursor-pointer relative z-10"
            onClick={() => setError(null)}
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== LOBBY ===== */}
      {view.phase === 'lobby' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-8 px-5 relative z-10">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold text-white">Waiting for players</h2>
            <p className="text-zinc-500 text-sm">
              Share code{' '}
              <span className="font-mono text-lg text-white bg-white/[0.06] px-3 py-1 rounded-lg border border-white/[0.08]">
                {view.roomCode}
              </span>
            </p>
          </div>
          <div className="glass rounded-2xl p-5 w-full max-w-xs space-y-3">
            {view.players.map(p => (
              <div key={p.id} className="flex items-center gap-3">
                <div className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold',
                  p.id === playerId ? 'bg-indigo-600 text-white' : 'bg-white/[0.06] text-zinc-400',
                )}>
                  {p.displayName.charAt(0).toUpperCase()}
                </div>
                <span className={cn('text-sm font-medium', p.id === playerId ? 'text-white' : 'text-zinc-400')}>
                  {p.displayName}
                  {p.id === playerId && <span className="text-zinc-600 ml-1 text-xs">(you)</span>}
                </span>
                {p.id === view.hostId && (
                  <span className="ml-auto text-[9px] uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20 font-semibold">Host</span>
                )}
              </div>
            ))}
          </div>
          {playerId === view.hostId && view.players.length >= 2 && (
            <Button onClick={handleStartGame} className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold h-12 px-8 rounded-xl text-base">
              Start Game
            </Button>
          )}
          {playerId === view.hostId && view.players.length < 2 && (
            <p className="text-zinc-600 text-sm">Waiting for more players...</p>
          )}
          {playerId !== view.hostId && (
            <p className="text-zinc-600 text-sm">Waiting for host to start...</p>
          )}
        </div>
      )}

      {/* ===== PEEK ===== */}
      {view.phase === 'peek' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-8 px-5 relative z-10">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-bold">Memorize your bottom cards</h2>
            <p className="text-zinc-500 text-sm">These will be hidden once the game starts</p>
          </div>
          <div className="glass rounded-2xl p-6">
            <div className="flex flex-col items-center gap-3">
              <div className="flex gap-3">
                <GameCard faceUp={false} />
                <GameCard faceUp={false} />
              </div>
              <div className="flex gap-3">
                {view.myHand.slice(2, 4).map((cv, i) => (
                  <GameCard key={i} card={cv.card} faceUp={cv.known} />
                ))}
              </div>
            </div>
          </div>
          {!peekReady ? (
            <Button onClick={handlePeekReady} className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold h-12 px-8 rounded-xl text-base">
              I&apos;ve memorized them
            </Button>
          ) : (
            <div className="flex items-center gap-2 text-zinc-500 text-sm">
              <div className="w-4 h-4 border-2 border-zinc-700 border-t-indigo-400 rounded-full animate-spin" />
              Waiting for others...
            </div>
          )}
        </div>
      )}

      {/* ===== PLAYING ===== */}
      {(view.phase === 'playing' || view.phase === 'final_round') && (
        <div className="flex-1 flex flex-col justify-between py-3 gap-1 relative z-10">
          <InstructionBanner view={view} playerId={playerId} blindSwapOwnIndex={blindSwapOwnIndex} isStacking={isStacking} />

          <div className="flex flex-wrap justify-center gap-3 px-4">
            {opponents.map(opp => (
              <OpponentHand
                key={opp.id}
                cardCount={opp.cardCount}
                displayName={opp.displayName}
                isCurrentTurn={view.currentTurnPlayerId === opp.id}
                hasCalledCambio={opp.hasCalledCambio}
                roundScore={opp.roundScore}
                onSelectCard={effectNeedsOpponentSelect ? (idx) => handleOpponentCardSelect(opp.id, idx) : undefined}
                validTargets={effectNeedsOpponentSelect ? Array.from({ length: opp.cardCount }, (_, i) => i) : undefined}
              />
            ))}
          </div>

          <div className="py-4">
            <DrawArea
              discardPile={view.discardPile}
              deckSize={view.deckSize}
              drawnCard={view.drawnCard}
              canDraw={canDraw}
              onDrawDeck={handleDrawDeck}
              stackingSecondsLeft={stackingTimeLeft}
            />
          </div>

          <div className="flex flex-col items-center gap-3 pb-3">
            <PlayerHand
              cards={view.myHand}
              selectedIndex={selectedCardIndex}
              onSelectCard={handleCardSelect}
              validTargets={effectNeedsOwnSelect ? view.myHand.map((_, i) => i) : undefined}
            />
            <ActionBar
              canDraw={canDraw}
              canDiscard={hasDrawn}
              canSwap={hasDrawn && selectedCardIndex !== null}
              canCambio={canDraw && !view.cambioCallerId}
              canStick={canStick}
              canSkipEffect={hasPendingEffect && view.pendingEffect?.playerId === playerId}
              isMyTurn={isMyTurn}
              hasDrawn={hasDrawn}
              onDiscard={handleDiscard}
              onSwap={handleSwap}
              onCambio={handleCambio}
              onSkipEffect={handleSkipEffect}
              effectType={view.pendingEffect?.type ?? undefined}
            />
          </div>
        </div>
      )}

      {/* ===== SCORING — suspenseful reveal ===== */}
      {view.phase === 'scoring' && (
        <ScoringReveal view={view} playerId={playerId} onNextRound={handleStartGame} isHost={playerId === view.hostId} />
      )}

      {/* ===== FINISHED ===== */}
      {view.phase === 'finished' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-5 relative z-10">
          <h2 className="text-3xl font-black tracking-tight">Game Over</h2>
          <div className="space-y-2.5 w-full max-w-sm">
            {view.players
              .sort((a, b) => (view.cumulativeScores[a.id] ?? 0) - (view.cumulativeScores[b.id] ?? 0))
              .map((p, i) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.12 }}
                  className={cn(
                    'flex items-center justify-between rounded-xl px-5 py-4',
                    i === 0
                      ? 'bg-gradient-to-r from-amber-500/10 to-orange-500/5 ring-1 ring-amber-500/30 shadow-[0_0_30px_rgba(245,158,11,0.08)]'
                      : 'glass',
                  )}
                >
                  <div className="flex items-center gap-3">
                    {i === 0 && <span className="text-xl">&#x1F451;</span>}
                    <span className="font-bold">{p.displayName}</span>
                  </div>
                  <span className="text-xl font-black font-mono">{view.cumulativeScores[p.id]}</span>
                </motion.div>
              ))}
          </div>
          <Button
            onClick={handleBackToLobby}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold h-11 px-6 rounded-xl mt-2"
          >
            Back to Lobby
          </Button>
        </div>
      )}

      {/* Effect dialog */}
      {view.pendingEffect && view.pendingEffect.playerId === playerId &&
        (view.pendingEffect.phase === 'reveal' || view.pendingEffect.phase === 'decide_swap') && (
        <EffectDialog
          effect={view.pendingEffect}
          onSkip={view.pendingEffect.phase === 'decide_swap' ? () => handlePeekSwapDecide(false) : handleSkipEffect}
        />
      )}

      {view.pendingEffect?.phase === 'decide_swap' && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex gap-3 glass-strong rounded-2xl px-6 py-3 shadow-2xl">
          <Button onClick={() => handlePeekSwapDecide(true)} className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl">
            Swap Cards
          </Button>
          <Button onClick={() => handlePeekSwapDecide(false)} className="bg-white/5 hover:bg-white/10 text-zinc-300 rounded-xl border border-white/10">
            Keep
          </Button>
        </div>
      )}
    </div>
  );
}

// Suspenseful card-by-card scoring reveal
function ScoringReveal({ view, playerId, onNextRound, isHost }: { view: PlayerView; playerId: string; onNextRound: () => void; isHost: boolean }) {
  const sortedPlayers = useMemo(
    () => [...view.players].sort((a, b) => (a.roundScore ?? 0) - (b.roundScore ?? 0)),
    [view.players],
  );

  const totalCards = sortedPlayers.reduce((sum, p) => sum + (p.hand?.length ?? 0), 0);
  const [revealedCount, setRevealedCount] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (revealedCount >= totalCards) {
      setDone(true);
      return;
    }
    const timer = setTimeout(() => setRevealedCount(c => c + 1), 600);
    return () => clearTimeout(timer);
  }, [revealedCount, totalCards]);

  let cardsSoFar = 0;

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 px-5 relative z-10">
      <h2 className="text-2xl font-bold">Round {view.round} Results</h2>
      <div className="space-y-3 w-full max-w-md">
        {sortedPlayers.map((p, pi) => {
          const hand = p.hand ?? [];
          const playerStartIndex = cardsSoFar;
          cardsSoFar += hand.length;

          const visibleCards = Math.max(0, Math.min(hand.length, revealedCount - playerStartIndex));
          const runningScore = hand.slice(0, visibleCards).reduce((s, c) => s + c.pointValue, 0);
          const allRevealed = visibleCards >= hand.length;

          let displayScore = runningScore;
          if (allRevealed && done && p.id === view.cambioCallerId) {
            const otherPlayers = sortedPlayers.filter(op => op.id !== view.cambioCallerId);
            const lowestOther = Math.min(...otherPlayers.map(op => op.roundScore ?? Infinity));
            if ((p.roundScore ?? 0) > lowestOther) {
              displayScore = (p.roundScore ?? 0);
            }
          }

          return (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, x: -15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: pi * 0.08 }}
              className={cn(
                'rounded-xl px-4 py-3',
                pi === 0 && done ? 'glass-strong ring-1 ring-indigo-500/30' : 'glass',
              )}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-mono text-zinc-600 w-5">#{pi + 1}</span>
                  <span className="font-semibold text-sm">{p.displayName}</span>
                  {p.id === view.cambioCallerId && (
                    <span className="text-[9px] uppercase tracking-wider text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded-full border border-amber-500/20 font-bold">Cambio</span>
                  )}
                </div>
                <div className="text-right">
                  <motion.span
                    key={displayScore}
                    initial={{ scale: 1.3, color: '#818cf8' }}
                    animate={{ scale: 1, color: '#ffffff' }}
                    className="text-base font-bold inline-block"
                  >
                    {visibleCards > 0 ? displayScore : '—'}
                  </motion.span>
                  {done && (
                    <div className="text-[10px] text-zinc-600">Total {view.cumulativeScores[p.id]}</div>
                  )}
                </div>
              </div>
              <div className="flex gap-1.5">
                {hand.map((card, ci) => {
                  const isVisible = ci < visibleCards;
                  return (
                    <motion.div
                      key={ci}
                      initial={false}
                      animate={isVisible ? { rotateY: 0, scale: [1, 1.1, 1] } : { rotateY: 180 }}
                      transition={{ duration: 0.4 }}
                    >
                      <GameCard card={isVisible ? card : null} faceUp={isVisible} small />
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          );
        })}
      </div>
      <AnimatePresence>
        {done && isHost && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Button onClick={onNextRound} className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold h-11 px-6 rounded-xl mt-2">
              Next Round
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TurnBanner({ view, playerId, isStacking }: { view: PlayerView; playerId: string; isStacking: boolean }) {
  const isMyTurn = view.currentTurnPlayerId === playerId;
  const current = view.players.find(p => p.id === view.currentTurnPlayerId);
  const isFinal = view.phase === 'final_round';

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={(view.currentTurnPlayerId ?? '') + (view.turnState?.phase ?? '') + (isStacking ? 'stack' : '')}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className={cn(
          'text-center py-2.5 px-4 border-b relative z-10',
          isStacking
            ? 'bg-emerald-500/5 border-emerald-500/10'
            : isMyTurn
              ? 'bg-indigo-500/8 border-indigo-500/15'
              : 'border-white/[0.03]',
          isFinal && !isStacking && 'bg-amber-500/5 border-amber-500/10',
        )}
      >
        {isFinal && !isStacking && (
          <div className="text-[9px] uppercase tracking-[0.2em] text-amber-500/70 font-bold mb-0.5">
            Final Round &mdash; {view.finalRoundPlayersRemaining.length} turn{view.finalRoundPlayersRemaining.length !== 1 ? 's' : ''} left
          </div>
        )}
        {isStacking ? (
          <div className="flex items-center justify-center gap-2">
            <motion.div
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
              className="w-2 h-2 rounded-full bg-emerald-400"
            />
            <span className="text-sm font-semibold text-emerald-300">Stacking window</span>
          </div>
        ) : isMyTurn ? (
          <div className="flex items-center justify-center gap-2">
            <motion.div
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="w-2 h-2 rounded-full bg-indigo-400"
            />
            <span className="text-sm font-semibold text-indigo-300">Your turn</span>
          </div>
        ) : (
          <span className="text-sm text-zinc-500">
            <span className="text-zinc-400 font-medium">{current?.displayName}</span>&apos;s turn
          </span>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

function InstructionBanner({ view, playerId, blindSwapOwnIndex, isStacking }: { view: PlayerView; playerId: string; blindSwapOwnIndex: number | null; isStacking: boolean }) {
  const isMyTurn = view.currentTurnPlayerId === playerId;
  const pe = view.pendingEffect;

  let text = '';
  let accent = 'text-zinc-600';

  if (isStacking) {
    text = 'Tap a matching card in your hand to stick it';
    accent = 'text-emerald-400/70';
  } else if (pe && pe.playerId === playerId) {
    accent = 'text-violet-400/80';
    switch (pe.type) {
      case 'peek_own': text = pe.phase === 'reveal' ? 'Memorize this card, then dismiss' : 'Select one of your cards to peek at'; break;
      case 'peek_other': text = pe.phase === 'reveal' ? 'Memorize this card, then dismiss' : "Select one of an opponent's cards"; break;
      case 'blind_swap': text = blindSwapOwnIndex !== null ? "Now pick an opponent's card to swap with" : 'Pick one of your cards, then an opponent\'s'; break;
      case 'peek_swap':
        if (pe.phase === 'decide_swap') text = 'Swap these cards or keep them?';
        else if (pe.phase === 'select_other') text = "Now pick an opponent's card";
        else text = 'Pick one of your cards to peek at'; break;
    }
  } else if (isMyTurn) {
    if (view.turnState?.phase === 'drawn') {
      text = 'Swap with a card in your hand, or discard';
      accent = 'text-indigo-400/70';
    } else {
      text = 'Draw a card or call Cambio';
      accent = 'text-indigo-400/70';
    }
  } else {
    text = 'Not your turn — watch for cards to stick';
    accent = 'text-zinc-600';
  }

  return (
    <motion.p
      key={text}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={cn('text-center text-xs font-medium px-4 py-1.5', accent)}
    >
      {text}
    </motion.p>
  );
}
