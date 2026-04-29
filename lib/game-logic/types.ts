export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';

export type Rank =
  | 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | 'J' | 'Q' | 'K' | 'Joker';

export type SpecialEffect =
  | 'peek_own'
  | 'peek_other'
  | 'blind_swap'
  | 'peek_swap'
  | null;

export interface Card {
  id: string;
  suit: Suit | null;
  rank: Rank;
  pointValue: number;
  specialEffect: SpecialEffect;
}

export interface Player {
  id: string;
  displayName: string;
  hand: Card[];
  revealedCardIndices: number[];
  hasCalledCambio: boolean;
  turnComplete: boolean;
  roundScore: number | null;
  connected: boolean;
}

export type GamePhase = 'lobby' | 'setup' | 'peek' | 'playing' | 'final_round' | 'scoring' | 'finished';

export interface GameState {
  id: string;
  roomCode: string;
  hostId: string;
  players: Player[];
  deck: Card[];
  discardPile: Card[];
  currentTurnPlayerId: string | null;
  cambioCallerId: string | null;
  finalRoundPlayersRemaining: string[];
  phase: GamePhase;
  round: number;
  cumulativeScores: Record<string, number>;
  discardLockUntil: number | null;
  turnState: TurnState | null;
  pendingEffect: PendingEffect | null;
  turnOrder: string[];
  dealerIndex: number;
  peekPlayersReady: string[];
  lastAction: GameAction | null;
  stackingPhaseEnd: number | null;
  pendingEffectAfterStack: { type: SpecialEffect; playerId: string; card: Card } | null;
}

export type TurnState = {
  playerId: string;
  drawnCard: Card | null;
  drawnFrom: 'deck' | null;
  phase: 'start' | 'drawn' | 'effect_pending' | 'effect_resolving';
};

export type PendingEffect = {
  type: SpecialEffect;
  playerId: string;
  card: Card;
  selectedOwnIndex?: number;
  selectedOtherPlayerId?: string;
  selectedOtherIndex?: number;
  revealedCard?: Card;
  revealedOwnCard?: Card;
  revealedOtherCard?: Card;
};

export type GameAction =
  | { type: 'draw_deck'; playerId: string }
  | { type: 'swap_card'; playerId: string; handIndex: number }
  | { type: 'discard_drawn'; playerId: string }
  | { type: 'call_cambio'; playerId: string }
  | { type: 'stick'; playerId: string; handIndex: number }
  | { type: 'peek_own_select'; playerId: string; handIndex: number }
  | { type: 'peek_other_select'; playerId: string; targetPlayerId: string; handIndex: number }
  | { type: 'blind_swap_select'; playerId: string; ownIndex: number; targetPlayerId: string; targetIndex: number }
  | { type: 'peek_swap_own_select'; playerId: string; handIndex: number }
  | { type: 'peek_swap_other_select'; playerId: string; targetPlayerId: string; handIndex: number }
  | { type: 'peek_swap_decide'; playerId: string; doSwap: boolean }
  | { type: 'skip_effect'; playerId: string }
  | { type: 'peek_ready'; playerId: string }
  | { type: 'start_game'; playerId: string };

export interface PlayerView {
  id: string;
  roomCode: string;
  hostId: string;
  players: PlayerViewData[];
  discardPile: Card[];
  deckSize: number;
  currentTurnPlayerId: string | null;
  cambioCallerId: string | null;
  finalRoundPlayersRemaining: string[];
  phase: GamePhase;
  round: number;
  cumulativeScores: Record<string, number>;
  turnState: TurnState | null;
  pendingEffect: PendingEffectView | null;
  myHand: CardView[];
  drawnCard: Card | null;
  turnOrder: string[];
  lastAction: GameAction | null;
  stackingPhaseEnd: number | null;
}

export interface PlayerViewData {
  id: string;
  displayName: string;
  cardCount: number;
  hasCalledCambio: boolean;
  turnComplete: boolean;
  roundScore: number | null;
  hand?: Card[];
}

export interface CardView {
  known: boolean;
  card: Card | null;
}

export interface PendingEffectView {
  type: SpecialEffect;
  playerId: string;
  phase: 'select_own' | 'select_other' | 'select_both' | 'reveal' | 'decide_swap';
  revealedCard?: Card;
  revealedOwnCard?: Card;
  revealedOtherCard?: Card;
}
