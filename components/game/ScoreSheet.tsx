'use client';

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { PlayerView } from '@/lib/game-logic/types';

interface ScoreSheetProps {
  view: PlayerView;
}

export function ScoreSheet({ view }: ScoreSheetProps) {
  return (
    <Sheet>
      <SheetTrigger className="text-xs font-medium text-zinc-500 hover:text-zinc-300 bg-white/[0.03] hover:bg-white/[0.06] px-3 py-1.5 rounded-lg border border-white/[0.06] transition-all">
        Scores
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Scores &mdash; Round {view.round}</SheetTitle>
        </SheetHeader>
        <div className="mt-6 space-y-1">
          {view.players
            .sort((a, b) => (view.cumulativeScores[a.id] ?? 0) - (view.cumulativeScores[b.id] ?? 0))
            .map(p => (
              <div key={p.id} className="flex items-center justify-between py-3 px-3 rounded-lg hover:bg-white/[0.02]">
                <span className="font-medium text-sm">{p.displayName}</span>
                <div className="flex items-center gap-3">
                  {p.roundScore !== null && (
                    <span className="text-xs text-zinc-500">+{p.roundScore}</span>
                  )}
                  <span className="font-bold text-base font-mono">
                    {view.cumulativeScores[p.id] ?? 0}
                  </span>
                </div>
              </div>
            ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
