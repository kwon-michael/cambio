'use client';

import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface ActionBarProps {
  canDraw: boolean;
  canDiscard: boolean;
  canSwap: boolean;
  canCambio: boolean;
  canStick: boolean;
  canSkipEffect: boolean;
  isMyTurn: boolean;
  hasDrawn: boolean;
  onDiscard: () => void;
  onSwap: () => void;
  onCambio: () => void;
  onSkipEffect: () => void;
  effectType?: string;
}

function effectLabel(type?: string): string {
  switch (type) {
    case 'peek_own': return 'Peek';
    case 'peek_other': return 'Peek';
    case 'blind_swap': return 'Swap';
    case 'peek_swap': return 'Peek & Swap';
    default: return 'Effect';
  }
}

export function ActionBar({
  canDiscard,
  canSwap,
  canCambio,
  canStick,
  canSkipEffect,
  isMyTurn,
  hasDrawn,
  onDiscard,
  onSwap,
  onCambio,
  onSkipEffect,
  effectType,
}: ActionBarProps) {
  const showBar = isMyTurn || canSkipEffect || canStick;

  return (
    <AnimatePresence mode="wait">
      {showBar && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          className="flex items-center gap-2.5 justify-center flex-wrap glass-strong rounded-2xl px-5 py-3"
        >
          {hasDrawn && canSwap && (
            <Tooltip>
              <TooltipTrigger>
                <Button
                  size="sm"
                  onClick={onSwap}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl h-9 px-4 text-sm gap-1.5"
                >
                  <ArrowsIcon />
                  Swap
                </Button>
              </TooltipTrigger>
              <TooltipContent>Replace the selected card with the drawn card</TooltipContent>
            </Tooltip>
          )}
          {hasDrawn && canDiscard && (
            <Tooltip>
              <TooltipTrigger>
                <Button
                  size="sm"
                  onClick={onDiscard}
                  className="bg-white/8 hover:bg-white/12 text-zinc-300 font-medium rounded-xl h-9 px-4 text-sm border border-white/10 gap-1.5"
                >
                  <DownIcon />
                  Discard
                </Button>
              </TooltipTrigger>
              <TooltipContent>Discard the drawn card (may trigger its effect)</TooltipContent>
            </Tooltip>
          )}
          {canCambio && (
            <Tooltip>
              <TooltipTrigger>
                <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                  <Button
                    size="sm"
                    onClick={onCambio}
                    className={cn(
                      'font-black tracking-wider text-sm h-9 px-6 rounded-xl',
                      'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400',
                      'text-white shadow-[0_0_20px_rgba(245,158,11,0.25)]',
                    )}
                  >
                    CAMBIO
                  </Button>
                </motion.div>
              </TooltipTrigger>
              <TooltipContent>Call Cambio! Everyone gets one final turn</TooltipContent>
            </Tooltip>
          )}
          {canSkipEffect && (
            <Button
              size="sm"
              onClick={onSkipEffect}
              className="bg-white/5 hover:bg-white/10 text-zinc-400 font-medium rounded-xl h-9 px-4 text-sm border border-white/5"
            >
              Skip {effectLabel(effectType)}
            </Button>
          )}
          {canStick && !isMyTurn && !canSkipEffect && (
            <span className="text-xs text-amber-400/60 animate-pulse">
              Tap your card to stick
            </span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ArrowsIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 3l4 4-4 4" /><path d="M20 7H4" /><path d="M8 21l-4-4 4-4" /><path d="M4 17h16" />
    </svg>
  );
}

function DownIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5v14" /><path d="m19 12-7 7-7-7" />
    </svg>
  );
}
