import { NextRequest } from 'next/server';
import { gameEvents } from '@/lib/realtime/event-emitter';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const gameId = request.nextUrl.searchParams.get('gameId');

  if (!gameId) {
    return Response.json({ error: 'Missing gameId' }, { status: 400 });
  }

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();

      const send = (data: string) => {
        controller.enqueue(encoder.encode(`data: ${data}\n\n`));
      };

      send(JSON.stringify({ type: 'connected' }));

      const unsubscribe = gameEvents.subscribe(gameId, (_id, data) => {
        try {
          send(JSON.stringify(data));
        } catch {
          unsubscribe();
        }
      });

      request.signal.addEventListener('abort', () => {
        unsubscribe();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
