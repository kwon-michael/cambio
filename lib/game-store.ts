import { GameState, GameAction } from './game-logic/types';
import { createGame, addPlayer, removePlayer, processAction, getPlayerView, checkTimers } from './game-logic/engine';

const globalStore = globalThis as unknown as {
  __cambio_games?: Map<string, GameState>;
  __cambio_rooms?: Map<string, string>;
};

if (!globalStore.__cambio_games) globalStore.__cambio_games = new Map();
if (!globalStore.__cambio_rooms) globalStore.__cambio_rooms = new Map();

const games = globalStore.__cambio_games;
const roomCodes = globalStore.__cambio_rooms;

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function createRoom(hostId: string, hostName: string): GameState {
  let code = generateRoomCode();
  while (roomCodes.has(code)) {
    code = generateRoomCode();
  }

  const game = createGame(code, hostId, hostName);
  games.set(game.id, game);
  roomCodes.set(code, game.id);
  return game;
}

export function joinRoom(roomCode: string, playerId: string, displayName: string): GameState {
  const gameId = roomCodes.get(roomCode.toUpperCase());
  if (!gameId) throw new Error('Room not found');

  const game = games.get(gameId);
  if (!game) throw new Error('Game not found');

  const updated = addPlayer(game, playerId, displayName);
  games.set(gameId, updated);
  return updated;
}

export function leaveRoom(gameId: string, playerId: string): GameState | null {
  const game = games.get(gameId);
  if (!game) return null;

  const updated = removePlayer(game, playerId);
  if (updated.players.length === 0) {
    games.delete(gameId);
    roomCodes.delete(game.roomCode);
    return null;
  }

  if (playerId === updated.hostId && updated.players.length > 0) {
    updated.hostId = updated.players[0].id;
  }

  games.set(gameId, updated);
  return updated;
}

export function handleAction(gameId: string, action: GameAction): GameState {
  let game = games.get(gameId);
  if (!game) throw new Error('Game not found');

  game = checkTimers(game);
  games.set(gameId, game);

  const updated = processAction(game, action);
  games.set(gameId, updated);
  return updated;
}

export function getGame(gameId: string): GameState | undefined {
  return games.get(gameId);
}

export function getGameByCode(code: string): GameState | undefined {
  const gameId = roomCodes.get(code.toUpperCase());
  if (!gameId) return undefined;
  return games.get(gameId);
}

export function getPlayerGameView(gameId: string, playerId: string) {
  let game = games.get(gameId);
  if (!game) throw new Error('Game not found');
  game = checkTimers(game);
  games.set(gameId, game);
  return getPlayerView(game, playerId);
}
