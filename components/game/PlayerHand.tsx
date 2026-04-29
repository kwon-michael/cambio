'use client';

import { CardView, Card } from '@/lib/game-logic/types';
import { GameCard } from './GameCard';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

interface PlayerHandProps {
  cards: CardView[];
  selectedIndex: number | null;
  onSelectCard: (index: number) => void;
  disabled?: boolean;
  validTargets?: number[];
}

export function PlayerHand({ cards, selectedIndex, onSelectCard, disabled = false, validTargets }: PlayerHandProps) {
  const topRow = cards.slice(0, 2);
  const bottomRow = cards.slice(2, 4);
  const extraCards = cards.slice(4);

  const renderCard = (cv: CardView, index: number) => (
    <GameCard
      key={index}
      card={cv.card}
      faceUp={false}
      known={cv.known}
      selected={selectedIndex === index}
      disabled={disabled}
      validTarget={validTargets?.includes(index)}
      onClick={() => onSelectCard(index)}
    />
  );

  return (
    <div className="flex flex-col items-center gap-2 p-4 rounded-2xl glass">
      <div className="flex gap-3">
        {topRow.map((cv, i) => renderCard(cv, i))}
      </div>
      <div className="flex gap-3">
        {bottomRow.map((cv, i) => renderCard(cv, i + 2))}
      </div>
      {extraCards.length > 0 && (
        <div className="flex gap-2 flex-wrap justify-center pt-1 border-t border-white/5">
          {extraCards.map((cv, i) => renderCard(cv, i + 4))}
        </div>
      )}
    </div>
  );
}

interface OpponentHandProps {
  cardCount: number;
  displayName: string;
  isCurrentTurn: boolean;
  hasCalledCambio: boolean;
  selectedIndex?: number | null;
  onSelectCard?: (index: number) => void;
  validTargets?: number[];
  roundScore?: number | null;
  revealedCards?: Card[];
}

export function OpponentHand({
  cardCount,
  displayName,
  isCurrentTurn,
  hasCalledCambio,
  selectedIndex,
  onSelectCard,
  validTargets,
  roundScore,
  revealedCards,
}: OpponentHandProps) {
  const cards = Array.from({ length: cardCount }, (_, i) => i);
  const topRow = cards.slice(0, 2);
  const bottomRow = cards.slice(2, 4);
  const extraCards = cards.slice(4);

  const renderCard = (index: number) => (
    <GameCard
      key={index}
      card={revealedCards?.[index] ?? null}
      faceUp={!!revealedCards}
      small
      selected={selectedIndex === index}
      validTarget={validTargets?.includes(index)}
      onClick={onSelectCard ? () => onSelectCard(index) : undefined}
    />
  );

  return (
    <motion.div
      animate={isCurrentTurn ? { scale: 1.03 } : { scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className={cn(
        'flex flex-col items-center gap-2 p-3 rounded-2xl transition-all duration-300',
        isCurrentTurn
          ? 'glass-strong ring-1 ring-indigo-500/40 shadow-[0_0_30px_rgba(129,140,248,0.1)]'
          : 'glass',
        hasCalledCambio && 'ring-1 ring-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.08)]',
      )}
    >
      {/* Player name + status */}
      <div className="flex items-center gap-2">
        {isCurrentTurn && (
          <motion.div
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="w-2 h-2 rounded-full bg-indigo-400"
          />
        )}
        <span className={cn(
          'text-xs font-semibold truncate max-w-24',
          isCurrentTurn ? 'text-indigo-300' : 'text-zinc-400',
          hasCalledCambio && 'text-amber-400',
        )}>
          {displayName}
        </span>
        {hasCalledCambio && (
          <span className="text-[9px] font-bold text-amber-400 uppercase tracking-wider bg-amber-500/10 px-1.5 py-0.5 rounded-full border border-amber-500/20">
            Cambio
          </span>
        )}
        {roundScore !== null && roundScore !== undefined && (
          <span className="text-[10px] font-mono text-zinc-500">{roundScore}</span>
        )}
      </div>

      {/* Cards */}
      <div className="flex flex-col items-center gap-1">
        <div className="flex gap-1">{topRow.map(i => renderCard(i))}</div>
        {bottomRow.length > 0 && <div className="flex gap-1">{bottomRow.map(i => renderCard(i))}</div>}
        {extraCards.length > 0 && (
          <div className="flex gap-1 flex-wrap justify-center">{extraCards.map(i => renderCard(i))}</div>
        )}
      </div>
    </motion.div>
  );
}
