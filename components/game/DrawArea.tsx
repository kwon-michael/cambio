'use client';

import { Card } from '@/lib/game-logic/types';
import { GameCard } from './GameCard';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface DrawAreaProps {
  discardPile: Card[];
  deckSize: number;
  drawnCard: Card | null;
  canDraw: boolean;
  onDrawDeck: () => void;
  stackingSecondsLeft: number | null;
}

export function DrawArea({
  discardPile,
  deckSize,
  drawnCard,
  canDraw,
  onDrawDeck,
  stackingSecondsLeft,
}: DrawAreaProps) {
  const topDiscard = discardPile.length > 0 ? discardPile[discardPile.length - 1] : null;
  const isStacking = stackingSecondsLeft !== null && stackingSecondsLeft > 0;

  return (
    <div className="flex items-end gap-8 justify-center">
      {/* Discard */}
      <div className="flex flex-col items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-zinc-600">
          Discard
        </span>
        {topDiscard ? (
          <div className="relative">
            {discardPile.length > 1 && (
              <div className="absolute -bottom-0.5 -right-0.5 w-[68px] h-[96px] rounded-xl bg-white/[0.02] border border-white/[0.04]" />
            )}
            <GameCard faceUp card={topDiscard} disabled />
            {isStacking && (
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: stackingSecondsLeft, ease: 'linear' }}
                className="absolute -bottom-2.5 left-1 right-1 h-[3px] rounded-full bg-emerald-400/60 origin-left"
              />
            )}
          </div>
        ) : (
          <div className="w-[68px] h-[96px] rounded-xl border border-dashed border-white/10 flex items-center justify-center">
            <span className="text-[10px] text-zinc-700">Empty</span>
          </div>
        )}
        {isStacking && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-[10px] text-emerald-400/70 font-medium"
          >
            Stick now!
          </motion.span>
        )}
        <span className="text-[10px] text-zinc-700">{discardPile.length}</span>
      </div>

      {/* Draw */}
      <div className="flex flex-col items-center gap-2">
        <span className={cn(
          'text-[10px] font-semibold uppercase tracking-[0.15em]',
          canDraw ? 'text-emerald-400' : 'text-zinc-600',
        )}>
          Draw
        </span>
        {deckSize > 0 ? (
          <div className="relative">
            {deckSize > 2 && (
              <div className="absolute -bottom-1 -right-1 w-[68px] h-[96px] rounded-xl bg-white/[0.01] border border-white/[0.03]" />
            )}
            {deckSize > 1 && (
              <div className="absolute -bottom-0.5 -right-0.5 w-[68px] h-[96px] rounded-xl bg-white/[0.02] border border-white/[0.04]" />
            )}
            <GameCard
              faceUp={false}
              onClick={canDraw ? onDrawDeck : undefined}
              disabled={!canDraw}
              validTarget={canDraw}
            />
          </div>
        ) : (
          <div className="w-[68px] h-[96px] rounded-xl border border-dashed border-white/10 flex items-center justify-center">
            <span className="text-[10px] text-zinc-700">Empty</span>
          </div>
        )}
        {canDraw && (
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[10px] text-emerald-400/80">
            Click to draw
          </motion.span>
        )}
        <span className="text-[10px] text-zinc-700">{deckSize}</span>
      </div>

      {/* Drawn card */}
      <AnimatePresence>
        {drawnCard && (
          <motion.div
            initial={{ opacity: 0, x: -20, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.9 }}
            className="flex flex-col items-center gap-2"
          >
            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-indigo-400">
              In Hand
            </span>
            <div className="rounded-xl shadow-[0_0_24px_rgba(129,140,248,0.2)]">
              <GameCard card={drawnCard} faceUp />
            </div>
            <span className="text-[10px] text-indigo-400/70">Swap or discard</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
