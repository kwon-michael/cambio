import { NextRequest } from 'next/server';
import { joinRoom } from '@/lib/game-store';
import { gameEvents } from '@/lib/realtime/event-emitter';

export async function POST(request: NextRequest) {
  try {
    const { roomCode, playerId, displayName } = await request.json();
    if (!roomCode || !playerId || !displayName) {
      return Response.json({ error: 'Missing fields' }, { status: 400 });
    }

    const game = joinRoom(roomCode, playerId, displayName);
    gameEvents.emit(game.id, { type: 'player_joined', playerId, displayName });
    return Response.json({ gameId: game.id, roomCode: game.roomCode });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return Response.json({ error: message }, { status: 400 });
  }
}
