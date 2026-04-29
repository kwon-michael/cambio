import { NextRequest } from 'next/server';
import { handleAction } from '@/lib/game-store';
import { gameEvents } from '@/lib/realtime/event-emitter';
import { GameAction } from '@/lib/game-logic/types';

export async function POST(request: NextRequest) {
  try {
    const { gameId, action } = (await request.json()) as { gameId: string; action: GameAction };
    if (!gameId || !action) {
      return Response.json({ error: 'Missing gameId or action' }, { status: 400 });
    }

    const game = handleAction(gameId, action);
    gameEvents.emit(gameId, { type: 'state_update', phase: game.phase });
    return Response.json({ success: true });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return Response.json({ error: message }, { status: 400 });
  }
}
