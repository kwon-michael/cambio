'use client';

import { motion } from 'framer-motion';
import { Card } from '@/lib/game-logic/types';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface GameCardProps {
  card?: Card | null;
  faceUp?: boolean;
  known?: boolean;
  selected?: boolean;
  disabled?: boolean;
  validTarget?: boolean;
  penalty?: boolean;
  small?: boolean;
  onClick?: () => void;
}

function getSuitSymbol(suit: string | null): string {
  switch (suit) {
    case 'hearts': return '♥';
    case 'diamonds': return '♦';
    case 'clubs': return '♣';
    case 'spades': return '♠';
    default: return '★';
  }
}

function isRed(suit: string | null): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

function getDisplayRank(rank: string): string {
  if (rank === 'Joker') return 'JKR';
  return rank;
}

function getEffectHint(card: Card): string | null {
  switch (card.specialEffect) {
    case 'peek_own': return `${card.rank}: Peek at one of your own cards`;
    case 'peek_other': return `${card.rank}: Peek at an opponent’s card`;
    case 'blind_swap': return `${card.rank}: Blind swap with an opponent`;
    case 'peek_swap': return `Black K: Peek at both, then choose to swap`;
    default: return null;
  }
}

export function GameCard({
  card,
  faceUp = false,
  known = false,
  selected = false,
  disabled = false,
  validTarget = false,
  penalty = false,
  small = false,
  onClick,
}: GameCardProps) {
  const showFace = faceUp && card;
  const w = small ? 'w-[52px] h-[72px]' : 'w-[68px] h-[96px]';
  const interactive = !disabled && !!onClick;

  const effectHint = showFace && card ? getEffectHint(card) : null;
  const red = showFace && card ? isRed(card.suit) : false;

  const inner = (
    <motion.div
      onClick={disabled ? undefined : onClick}
      whileHover={interactive ? { scale: 1.06, y: -3 } : undefined}
      whileTap={interactive ? { scale: 0.96 } : undefined}
      animate={selected ? { scale: 1.06, y: -5 } : { scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      className={cn(
        w,
        'rounded-xl flex flex-col items-center justify-center select-none relative',
        interactive ? 'cursor-pointer' : 'cursor-default',

        showFace
          ? 'bg-[#1a1a2e] border border-white/10 shadow-lg'
          : penalty
            ? 'bg-gradient-to-br from-rose-900/80 to-rose-950 border border-rose-500/30'
            : 'bg-gradient-to-br from-[#1e1e3a] to-[#12122a] border border-white/[0.07]',

        selected && 'ring-2 ring-indigo-400 border-indigo-400/60 shadow-[0_0_20px_rgba(129,140,248,0.3)]',
        validTarget && !selected && 'ring-2 ring-emerald-400 border-emerald-400/60 shadow-[0_0_20px_rgba(52,211,153,0.25)] animate-pulse',
        disabled && 'opacity-30 cursor-not-allowed',
        known && !faceUp && !selected && !validTarget && 'ring-1 ring-amber-500/50',
      )}
    >
      {showFace && card ? (
        <>
          {/* Top-left rank/suit */}
          <div className="absolute top-1.5 left-2 flex flex-col items-center leading-none">
            <span className={cn(
              'font-bold',
              small ? 'text-[10px]' : 'text-xs',
              red ? 'text-rose-400' : 'text-zinc-300',
            )}>
              {getDisplayRank(card.rank)}
            </span>
            <span className={cn(
              small ? 'text-[9px]' : 'text-[10px]',
              red ? 'text-rose-400' : 'text-zinc-400',
            )}>
              {getSuitSymbol(card.suit)}
            </span>
          </div>

          {/* Center suit */}
          <span className={cn(
            'font-normal',
            small ? 'text-xl' : 'text-3xl',
            red ? 'text-rose-400/80' : 'text-zinc-400/60',
          )}>
            {getSuitSymbol(card.suit)}
          </span>

          {/* Bottom-right rank/suit */}
          <div className="absolute bottom-1.5 right-2 flex flex-col items-center leading-none rotate-180">
            <span className={cn(
              'font-bold',
              small ? 'text-[10px]' : 'text-xs',
              red ? 'text-rose-400' : 'text-zinc-300',
            )}>
              {getDisplayRank(card.rank)}
            </span>
            <span className={cn(
              small ? 'text-[9px]' : 'text-[10px]',
              red ? 'text-rose-400' : 'text-zinc-400',
            )}>
              {getSuitSymbol(card.suit)}
            </span>
          </div>

          {/* Special effect indicator */}
          {card.specialEffect && (
            <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2">
              <div className={cn(
                'rounded-full bg-violet-500/80',
                small ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5',
                'flex items-center justify-center',
              )}>
                <span className={cn('text-white font-bold', small ? 'text-[6px]' : 'text-[7px]')}>fx</span>
              </div>
            </div>
          )}

          {/* Negative point badge */}
          {card.pointValue < 0 && (
            <div className="absolute top-1 right-1">
              <div className="w-3.5 h-3.5 rounded-full bg-emerald-500/80 flex items-center justify-center">
                <span className="text-[7px] text-white font-bold">-1</span>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Card back pattern */}
          <div className="absolute inset-[3px] rounded-lg border border-white/[0.04] overflow-hidden">
            <div className="w-full h-full bg-[repeating-conic-gradient(rgba(255,255,255,0.02)_0%_25%,transparent_0%_50%)] bg-[length:8px_8px]" />
          </div>
          <span className={cn(
            'text-white/10 font-black z-10 tracking-tighter',
            small ? 'text-sm' : 'text-lg',
          )}>
            C
          </span>
        </>
      )}

      {/* Known indicator */}
      {known && !faceUp && (
        <div className="absolute top-1 right-1 z-10">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.6)]" />
        </div>
      )}
    </motion.div>
  );

  if (effectHint && !small) {
    return (
      <Tooltip>
        <TooltipTrigger>{inner}</TooltipTrigger>
        <TooltipContent side="top" className="text-xs max-w-52">{effectHint}</TooltipContent>
      </Tooltip>
    );
  }

  return inner;
}
