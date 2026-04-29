'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PendingEffectView } from '@/lib/game-logic/types';
import { GameCard } from './GameCard';

interface EffectDialogProps {
  effect: PendingEffectView | null;
  onSkip: () => void;
}

function effectTitle(type: string | undefined): string {
  switch (type) {
    case 'peek_own': return 'Peek — 7 or 8';
    case 'peek_other': return 'Peek — 9 or 10';
    case 'blind_swap': return 'Blind Swap — J or Q';
    case 'peek_swap': return 'Peek & Swap — Black King';
    default: return 'Card Effect';
  }
}

function effectDescription(effect: PendingEffectView): string {
  switch (effect.type) {
    case 'peek_own':
      return effect.phase === 'reveal' ? 'Remember this card — it will be hidden again.' : 'Pick one of your face-down cards to reveal.';
    case 'peek_other':
      return effect.phase === 'reveal' ? "Remember your opponent's card." : "Pick one of an opponent's cards to peek at.";
    case 'blind_swap':
      return 'Pick your card then an opponent\'s — they swap without being revealed.';
    case 'peek_swap':
      if (effect.phase === 'decide_swap') return 'Now decide — swap them or keep them in place?';
      if (effect.phase === 'select_other') return "Pick an opponent's card to peek at and maybe swap.";
      return 'Pick one of your cards to peek at first.';
    default: return '';
  }
}

export function EffectDialog({ effect, onSkip }: EffectDialogProps) {
  const isOpen = !!effect;
  const showReveal = effect?.phase === 'reveal' || effect?.phase === 'decide_swap';

  return (
    <Dialog open={isOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{effectTitle(effect?.type ?? undefined)}</DialogTitle>
          <DialogDescription>{effect ? effectDescription(effect) : ''}</DialogDescription>
        </DialogHeader>

        {showReveal && effect && (
          <div className="flex items-center gap-6 justify-center py-6 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            {effect.revealedCard && (
              <div className="flex flex-col items-center gap-2">
                <GameCard card={effect.revealedCard} faceUp />
                <span className="text-[10px] text-zinc-500">{effect.revealedCard.pointValue}pts</span>
              </div>
            )}
            {effect.revealedOwnCard && (
              <div className="flex flex-col items-center gap-2">
                <span className="text-[10px] font-semibold text-indigo-400 uppercase tracking-wider">Yours</span>
                <GameCard card={effect.revealedOwnCard} faceUp />
                <span className="text-[10px] text-zinc-500">{effect.revealedOwnCard.pointValue}pts</span>
              </div>
            )}
            {effect.revealedOtherCard && (
              <div className="flex flex-col items-center gap-2">
                <span className="text-[10px] font-semibold text-rose-400 uppercase tracking-wider">Theirs</span>
                <GameCard card={effect.revealedOtherCard} faceUp />
                <span className="text-[10px] text-zinc-500">{effect.revealedOtherCard.pointValue}pts</span>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end pt-1">
          <Button
            onClick={onSkip}
            className={showReveal
              ? 'bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl'
              : 'bg-white/5 hover:bg-white/10 text-zinc-400 rounded-xl border border-white/10'
            }
          >
            {showReveal ? 'Got it' : 'Skip effect'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
