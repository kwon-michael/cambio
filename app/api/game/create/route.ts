import { NextRequest } from 'next/server';
import { createRoom } from '@/lib/game-store';

export async function POST(request: NextRequest) {
  try {
    const { playerId, displayName } = await request.json();
    if (!playerId || !displayName) {
      return Response.json({ error: 'Missing playerId or displayName' }, { status: 400 });
    }

    const game = createRoom(playerId, displayName);
    return Response.json({ gameId: game.id, roomCode: game.roomCode });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return Response.json({ error: message }, { status: 400 });
  }
}
