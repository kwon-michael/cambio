import { NextRequest } from 'next/server';
import { getPlayerGameView } from '@/lib/game-store';

export async function GET(request: NextRequest) {
  const gameId = request.nextUrl.searchParams.get('gameId');
  const playerId = request.nextUrl.searchParams.get('playerId');

  if (!gameId || !playerId) {
    return Response.json({ error: 'Missing gameId or playerId' }, { status: 400 });
  }

  try {
    const view = getPlayerGameView(gameId, playerId);
    return Response.json(view);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return Response.json({ error: message }, { status: 400 });
  }
}
