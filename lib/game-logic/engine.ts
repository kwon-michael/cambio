import { v4 as uuidv4 } from 'uuid';
import { GameState, GameAction, Player, Card, PlayerView, CardView, PlayerViewData, PendingEffectView } from './types';
import { createDeck, shuffleDeck, rankMatchesForStick } from './deck';

export function createGame(roomCode: string, hostId: string, hostName: string): GameState {
  return {
    id: uuidv4(),
    roomCode,
    hostId,
    players: [{
      id: hostId,
      displayName: hostName,
      hand: [],
      revealedCardIndices: [],
      hasCalledCambio: false,
      turnComplete: false,
      roundScore: null,
      connected: true,
    }],
    deck: [],
    discardPile: [],
    currentTurnPlayerId: null,
    cambioCallerId: null,
    finalRoundPlayersRemaining: [],
    phase: 'lobby',
    round: 0,
    cumulativeScores: { [hostId]: 0 },
    discardLockUntil: null,
    turnState: null,
    pendingEffect: null,
    turnOrder: [],
    dealerIndex: 0,
    peekPlayersReady: [],
    lastAction: null,
    stackingPhaseEnd: null,
    pendingEffectAfterStack: null,
  };
}

export function addPlayer(state: GameState, playerId: string, displayName: string): GameState {
  if (state.phase !== 'lobby') throw new Error('Game already started');
  if (state.players.length >= 10) throw new Error('Room is full');
  if (state.players.find(p => p.id === playerId)) throw new Error('Already in room');

  return {
    ...state,
    players: [...state.players, {
      id: playerId,
      displayName,
      hand: [],
      revealedCardIndices: [],
      hasCalledCambio: false,
      turnComplete: false,
      roundScore: null,
      connected: true,
    }],
    cumulativeScores: { ...state.cumulativeScores, [playerId]: 0 },
  };
}

export function removePlayer(state: GameState, playerId: string): GameState {
  if (state.phase !== 'lobby') throw new Error('Cannot leave during game');
  return {
    ...state,
    players: state.players.filter(p => p.id !== playerId),
  };
}

function dealCards(state: GameState): GameState {
  let deck = shuffleDeck(createDeck());
  const players = state.players.map(p => ({
    ...p,
    hand: [] as Card[],
    revealedCardIndices: [],
    hasCalledCambio: false,
    turnComplete: false,
    roundScore: null,
  }));

  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < players.length; j++) {
      const card = deck.pop()!;
      players[j].hand.push(card);
    }
  }

  const turnOrder = players.map(p => p.id);
  const firstPlayerIndex = (state.dealerIndex + 1) % players.length;

  return {
    ...state,
    deck,
    discardPile: [],
    players,
    turnOrder,
    currentTurnPlayerId: turnOrder[firstPlayerIndex],
    cambioCallerId: null,
    finalRoundPlayersRemaining: [],
    phase: 'peek',
    turnState: null,
    pendingEffect: null,
    discardLockUntil: null,
    peekPlayersReady: [],
    lastAction: null,
    stackingPhaseEnd: null,
    pendingEffectAfterStack: null,
  };
}

function advanceTurn(state: GameState): GameState {
  const { turnOrder, currentTurnPlayerId, cambioCallerId, finalRoundPlayersRemaining } = state;

  if (state.phase === 'final_round') {
    const remaining = finalRoundPlayersRemaining.filter(id => id !== currentTurnPlayerId);
    if (remaining.length === 0) {
      return scoreRound(state);
    }
    return {
      ...state,
      currentTurnPlayerId: remaining[0],
      finalRoundPlayersRemaining: remaining,
      turnState: { playerId: remaining[0], drawnCard: null, drawnFrom: null, phase: 'start' },
      pendingEffect: null,
    };
  }

  const currentIndex = turnOrder.indexOf(currentTurnPlayerId!);
  let nextIndex = (currentIndex + 1) % turnOrder.length;

  while (state.players.find(p => p.id === turnOrder[nextIndex])?.hasCalledCambio) {
    nextIndex = (nextIndex + 1) % turnOrder.length;
    if (nextIndex === currentIndex) break;
  }

  return {
    ...state,
    currentTurnPlayerId: turnOrder[nextIndex],
    turnState: { playerId: turnOrder[nextIndex], drawnCard: null, drawnFrom: null, phase: 'start' },
    pendingEffect: null,
  };
}

function reshuffleDiscard(state: GameState): GameState {
  if (state.deck.length > 0) return state;
  if (state.discardPile.length <= 1) return state;

  const topDiscard = state.discardPile[state.discardPile.length - 1];
  const cardsToShuffle = state.discardPile.slice(0, -1);
  const newDeck = shuffleDeck(cardsToShuffle);

  return {
    ...state,
    deck: newDeck,
    discardPile: [topDiscard],
  };
}

function scoreRound(state: GameState): GameState {
  const players = state.players.map(p => ({
    ...p,
    roundScore: p.hand.reduce((sum, card) => sum + card.pointValue, 0),
  }));

  const cumulativeScores = { ...state.cumulativeScores };
  for (const p of players) {
    cumulativeScores[p.id] = (cumulativeScores[p.id] || 0) + p.roundScore!;
  }

  if (state.cambioCallerId) {
    const caller = players.find(p => p.id === state.cambioCallerId)!;
    const otherPlayers = players.filter(p => p.id !== state.cambioCallerId);
    const lowestOther = Math.min(...otherPlayers.map(p => p.roundScore!));
    if (caller.roundScore! > lowestOther) {
      cumulativeScores[state.cambioCallerId] += 25;
      caller.roundScore = caller.roundScore! + 25;
    }
  }

  const anyOver100 = Object.values(cumulativeScores).some(s => s >= 100);

  return {
    ...state,
    players,
    cumulativeScores,
    phase: anyOver100 ? 'finished' : 'scoring',
    turnState: null,
    pendingEffect: null,
  };
}

export function processAction(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'start_game':
      return handleStartGame(state, action.playerId);
    case 'peek_ready':
      return handlePeekReady(state, action.playerId);
    case 'draw_deck':
      return handleDrawDeck(state, action.playerId);
    case 'swap_card':
      return handleSwapCard(state, action.playerId, action.handIndex);
    case 'discard_drawn':
      return handleDiscardDrawn(state, action.playerId);
    case 'call_cambio':
      return handleCallCambio(state, action.playerId);
    case 'stick':
      return handleStick(state, action.playerId, action.handIndex);
    case 'peek_own_select':
      return handlePeekOwnSelect(state, action.playerId, action.handIndex);
    case 'peek_other_select':
      return handlePeekOtherSelect(state, action.playerId, action.targetPlayerId, action.handIndex);
    case 'blind_swap_select':
      return handleBlindSwapSelect(state, action.playerId, action.ownIndex, action.targetPlayerId, action.targetIndex);
    case 'peek_swap_own_select':
      return handlePeekSwapOwnSelect(state, action.playerId, action.handIndex);
    case 'peek_swap_other_select':
      return handlePeekSwapOtherSelect(state, action.playerId, action.targetPlayerId, action.handIndex);
    case 'peek_swap_decide':
      return handlePeekSwapDecide(state, action.playerId, action.doSwap);
    case 'skip_effect':
      return handleSkipEffect(state, action.playerId);
    default:
      throw new Error(`Unknown action: ${(action as GameAction).type}`);
  }
}

function handleStartGame(state: GameState, playerId: string): GameState {
  if (playerId !== state.hostId) throw new Error('Only host can start');
  if (state.players.length < 2) throw new Error('Need at least 2 players');
  if (state.phase !== 'lobby' && state.phase !== 'scoring') throw new Error('Cannot start now');

  const newState = {
    ...state,
    round: state.round + 1,
    dealerIndex: state.phase === 'scoring' ? (state.dealerIndex + 1) % state.players.length : state.dealerIndex,
  };

  return dealCards(newState);
}

function handlePeekReady(state: GameState, playerId: string): GameState {
  if (state.phase !== 'peek') throw new Error('Not in peek phase');
  if (state.peekPlayersReady.includes(playerId)) return state;

  const ready = [...state.peekPlayersReady, playerId];
  const newPlayers = state.players.map(p => {
    if (p.id !== playerId) return p;
    const revealed = new Set(p.revealedCardIndices);
    if (p.hand.length > 2) revealed.add(2);
    if (p.hand.length > 3) revealed.add(3);
    return { ...p, revealedCardIndices: [...revealed] };
  });

  if (ready.length === state.players.length) {
    return {
      ...state,
      players: newPlayers,
      peekPlayersReady: ready,
      phase: 'playing',
      turnState: {
        playerId: state.currentTurnPlayerId!,
        drawnCard: null,
        drawnFrom: null,
        phase: 'start',
      },
    };
  }
  return { ...state, players: newPlayers, peekPlayersReady: ready };
}

function handleDrawDeck(state: GameState, playerId: string): GameState {
  if (state.phase !== 'playing' && state.phase !== 'final_round') throw new Error('Not in play phase');
  if (state.currentTurnPlayerId !== playerId) throw new Error('Not your turn');
  if (state.turnState?.phase !== 'start') throw new Error('Already drawn');

  let s = reshuffleDiscard(state);
  if (s.deck.length === 0) throw new Error('No cards available');

  const drawnCard = s.deck[s.deck.length - 1];
  const newDeck = s.deck.slice(0, -1);

  return {
    ...s,
    deck: newDeck,
    turnState: { playerId, drawnCard, drawnFrom: 'deck', phase: 'drawn' },
    lastAction: { type: 'draw_deck', playerId },
  };
}

function handleSwapCard(state: GameState, playerId: string, handIndex: number): GameState {
  if (state.turnState?.playerId !== playerId) throw new Error('Not your turn');
  if (state.turnState.phase !== 'drawn') throw new Error('Must draw first');
  if (!state.turnState.drawnCard) throw new Error('No drawn card');

  const player = state.players.find(p => p.id === playerId)!;
  if (handIndex < 0 || handIndex >= player.hand.length) throw new Error('Invalid hand index');

  const swappedCard = player.hand[handIndex];
  const newHand = [...player.hand];
  newHand[handIndex] = state.turnState.drawnCard;

  const newPlayers = state.players.map(p =>
    p.id === playerId
      ? {
          ...p,
          hand: newHand,
          revealedCardIndices: p.revealedCardIndices.filter(i => i !== handIndex),
        }
      : p
  );

  return {
    ...state,
    players: newPlayers,
    discardPile: [...state.discardPile, swappedCard],
    discardLockUntil: Date.now() + 300,
    lastAction: { type: 'swap_card', playerId, handIndex },
    turnState: null,
    stackingPhaseEnd: Date.now() + 3000,
    pendingEffectAfterStack: null,
  };
}

function handleDiscardDrawn(state: GameState, playerId: string): GameState {
  if (state.turnState?.playerId !== playerId) throw new Error('Not your turn');
  if (state.turnState.phase !== 'drawn') throw new Error('Must draw first');
  if (!state.turnState.drawnCard) throw new Error('No drawn card');

  const card = state.turnState.drawnCard;
  const newDiscardPile = [...state.discardPile, card];

  return {
    ...state,
    discardPile: newDiscardPile,
    turnState: null,
    discardLockUntil: Date.now() + 300,
    lastAction: { type: 'discard_drawn', playerId },
    stackingPhaseEnd: Date.now() + 3000,
    pendingEffect: null,
    pendingEffectAfterStack: card.specialEffect
      ? { type: card.specialEffect, playerId, card }
      : null,
  };
}

function handleCallCambio(state: GameState, playerId: string): GameState {
  if (state.phase !== 'playing') throw new Error('Cannot call Cambio now');
  if (state.currentTurnPlayerId !== playerId) throw new Error('Not your turn');
  if (state.turnState?.phase !== 'start') throw new Error('Cannot call Cambio after drawing');
  if (state.cambioCallerId) throw new Error('Cambio already called');

  const player = state.players.find(p => p.id === playerId)!;
  const newPlayers = state.players.map(p =>
    p.id === playerId ? { ...p, hasCalledCambio: true } : p
  );

  const remaining = state.turnOrder.filter(id => id !== playerId);
  const currentIndex = state.turnOrder.indexOf(playerId);
  const nextIndex = (currentIndex + 1) % state.turnOrder.length;
  const firstFinalPlayer = state.turnOrder[nextIndex] === playerId
    ? remaining[0]
    : state.turnOrder[nextIndex];

  const orderedRemaining: string[] = [];
  let idx = state.turnOrder.indexOf(firstFinalPlayer);
  while (orderedRemaining.length < remaining.length) {
    const pid = state.turnOrder[idx % state.turnOrder.length];
    if (pid !== playerId) orderedRemaining.push(pid);
    idx++;
  }

  return {
    ...state,
    players: newPlayers,
    cambioCallerId: playerId,
    phase: 'final_round',
    finalRoundPlayersRemaining: orderedRemaining,
    currentTurnPlayerId: orderedRemaining[0],
    turnState: { playerId: orderedRemaining[0], drawnCard: null, drawnFrom: null, phase: 'start' },
    lastAction: { type: 'call_cambio', playerId },
  };
}

function handleStick(state: GameState, playerId: string, handIndex: number): GameState {
  if (state.phase !== 'playing' && state.phase !== 'final_round') throw new Error('Not in play phase');
  if (state.discardPile.length === 0) throw new Error('No card to stick');

  const player = state.players.find(p => p.id === playerId);
  if (!player) throw new Error('Player not found');
  if (player.hasCalledCambio) throw new Error('Cambio caller cannot stick');

  const topDiscard = state.discardPile[state.discardPile.length - 1];

  if (state.lastAction?.type === 'discard_drawn' || state.lastAction?.type === 'swap_card') {
    const lastActor = state.lastAction.playerId;
    if (lastActor === playerId) throw new Error('Cannot stick your own discard');
  }

  if (handIndex < 0 || handIndex >= player.hand.length) throw new Error('Invalid hand index');

  const attemptedCard = player.hand[handIndex];

  if (rankMatchesForStick(attemptedCard.rank, topDiscard.rank)) {
    const newHand = player.hand.filter((_, i) => i !== handIndex);
    const newRevealedIndices = player.revealedCardIndices
      .filter(i => i !== handIndex)
      .map(i => (i > handIndex ? i - 1 : i));

    const newPlayers = state.players.map(p =>
      p.id === playerId ? { ...p, hand: newHand, revealedCardIndices: newRevealedIndices } : p
    );

    return {
      ...state,
      players: newPlayers,
      discardPile: [...state.discardPile, attemptedCard],
      discardLockUntil: Date.now() + 300,
      lastAction: { type: 'stick', playerId, handIndex },
      stackingPhaseEnd: state.stackingPhaseEnd ? Date.now() + 3000 : state.stackingPhaseEnd,
    };
  } else {
    let s = reshuffleDiscard(state);
    const penaltyCard = s.deck.length > 0 ? s.deck[s.deck.length - 1] : null;
    const newDeck = penaltyCard ? s.deck.slice(0, -1) : s.deck;
    const newHand = [...player.hand];
    if (penaltyCard) newHand.push(penaltyCard);

    const newPlayers = s.players.map(p =>
      p.id === playerId ? { ...p, hand: newHand } : p
    );

    return {
      ...s,
      deck: newDeck,
      players: newPlayers,
    };
  }
}

function handlePeekOwnSelect(state: GameState, playerId: string, handIndex: number): GameState {
  if (!state.pendingEffect || state.pendingEffect.type !== 'peek_own') throw new Error('No peek_own pending');
  if (state.pendingEffect.playerId !== playerId) throw new Error('Not your effect');

  const player = state.players.find(p => p.id === playerId)!;
  if (handIndex < 0 || handIndex >= player.hand.length) throw new Error('Invalid index');

  const revealedCard = player.hand[handIndex];
  const newPlayers = state.players.map(p =>
    p.id === playerId
      ? { ...p, revealedCardIndices: [...new Set([...p.revealedCardIndices, handIndex])] }
      : p
  );

  const newState: GameState = {
    ...state,
    players: newPlayers,
    pendingEffect: { ...state.pendingEffect, revealedCard, selectedOwnIndex: handIndex },
  };

  return advanceTurn(newState);
}

function handlePeekOtherSelect(state: GameState, playerId: string, targetPlayerId: string, handIndex: number): GameState {
  if (!state.pendingEffect || state.pendingEffect.type !== 'peek_other') throw new Error('No peek_other pending');
  if (state.pendingEffect.playerId !== playerId) throw new Error('Not your effect');
  if (targetPlayerId === playerId) throw new Error('Must target another player');

  const target = state.players.find(p => p.id === targetPlayerId);
  if (!target) throw new Error('Target not found');
  if (target.hasCalledCambio) throw new Error('Cannot target Cambio caller');
  if (handIndex < 0 || handIndex >= target.hand.length) throw new Error('Invalid index');

  const revealedCard = target.hand[handIndex];

  const newState: GameState = {
    ...state,
    pendingEffect: { ...state.pendingEffect, revealedCard, selectedOtherPlayerId: targetPlayerId, selectedOtherIndex: handIndex },
  };

  return advanceTurn(newState);
}

function handleBlindSwapSelect(state: GameState, playerId: string, ownIndex: number, targetPlayerId: string, targetIndex: number): GameState {
  if (!state.pendingEffect || state.pendingEffect.type !== 'blind_swap') throw new Error('No blind_swap pending');
  if (state.pendingEffect.playerId !== playerId) throw new Error('Not your effect');
  if (targetPlayerId === playerId) throw new Error('Must target another player');

  const player = state.players.find(p => p.id === playerId)!;
  const target = state.players.find(p => p.id === targetPlayerId)!;
  if (target.hasCalledCambio) throw new Error('Cannot target Cambio caller');

  if (ownIndex < 0 || ownIndex >= player.hand.length) throw new Error('Invalid own index');
  if (targetIndex < 0 || targetIndex >= target.hand.length) throw new Error('Invalid target index');

  const playerCard = player.hand[ownIndex];
  const targetCard = target.hand[targetIndex];

  const newPlayers = state.players.map(p => {
    if (p.id === playerId) {
      const newHand = [...p.hand];
      newHand[ownIndex] = targetCard;
      return {
        ...p,
        hand: newHand,
        revealedCardIndices: p.revealedCardIndices.filter(i => i !== ownIndex),
      };
    }
    if (p.id === targetPlayerId) {
      const newHand = [...p.hand];
      newHand[targetIndex] = playerCard;
      return {
        ...p,
        hand: newHand,
        revealedCardIndices: p.revealedCardIndices.filter(i => i !== targetIndex),
      };
    }
    return p;
  });

  const newState: GameState = { ...state, players: newPlayers };
  return advanceTurn(newState);
}

function handlePeekSwapOwnSelect(state: GameState, playerId: string, handIndex: number): GameState {
  if (!state.pendingEffect || state.pendingEffect.type !== 'peek_swap') throw new Error('No peek_swap pending');
  if (state.pendingEffect.playerId !== playerId) throw new Error('Not your effect');

  const player = state.players.find(p => p.id === playerId)!;
  if (handIndex < 0 || handIndex >= player.hand.length) throw new Error('Invalid index');

  const revealedOwnCard = player.hand[handIndex];
  const newPlayers = state.players.map(p =>
    p.id === playerId
      ? { ...p, revealedCardIndices: [...new Set([...p.revealedCardIndices, handIndex])] }
      : p
  );

  return {
    ...state,
    players: newPlayers,
    pendingEffect: { ...state.pendingEffect, selectedOwnIndex: handIndex, revealedOwnCard },
  };
}

function handlePeekSwapOtherSelect(state: GameState, playerId: string, targetPlayerId: string, handIndex: number): GameState {
  if (!state.pendingEffect || state.pendingEffect.type !== 'peek_swap') throw new Error('No peek_swap pending');
  if (state.pendingEffect.playerId !== playerId) throw new Error('Not your effect');
  if (state.pendingEffect.selectedOwnIndex === undefined) throw new Error('Select own card first');
  if (targetPlayerId === playerId) throw new Error('Must target another player');

  const target = state.players.find(p => p.id === targetPlayerId);
  if (!target) throw new Error('Target not found');
  if (target.hasCalledCambio) throw new Error('Cannot target Cambio caller');
  if (handIndex < 0 || handIndex >= target.hand.length) throw new Error('Invalid index');

  const revealedOtherCard = target.hand[handIndex];

  return {
    ...state,
    pendingEffect: {
      ...state.pendingEffect,
      selectedOtherPlayerId: targetPlayerId,
      selectedOtherIndex: handIndex,
      revealedOtherCard,
    },
  };
}

function handlePeekSwapDecide(state: GameState, playerId: string, doSwap: boolean): GameState {
  if (!state.pendingEffect || state.pendingEffect.type !== 'peek_swap') throw new Error('No peek_swap pending');
  if (state.pendingEffect.playerId !== playerId) throw new Error('Not your effect');

  if (doSwap) {
    const { selectedOwnIndex, selectedOtherPlayerId, selectedOtherIndex } = state.pendingEffect;
    if (selectedOwnIndex === undefined || !selectedOtherPlayerId || selectedOtherIndex === undefined) {
      throw new Error('Must select both cards first');
    }

    const player = state.players.find(p => p.id === playerId)!;
    const target = state.players.find(p => p.id === selectedOtherPlayerId)!;

    const playerCard = player.hand[selectedOwnIndex];
    const targetCard = target.hand[selectedOtherIndex];

    const newPlayers = state.players.map(p => {
      if (p.id === playerId) {
        const newHand = [...p.hand];
        newHand[selectedOwnIndex] = targetCard;
        return {
          ...p,
          hand: newHand,
          revealedCardIndices: p.revealedCardIndices.filter(i => i !== selectedOwnIndex),
        };
      }
      if (p.id === selectedOtherPlayerId) {
        const newHand = [...p.hand];
        newHand[selectedOtherIndex] = playerCard;
        return {
          ...p,
          hand: newHand,
          revealedCardIndices: p.revealedCardIndices.filter(i => i !== selectedOtherIndex),
        };
      }
      return p;
    });

    return advanceTurn({ ...state, players: newPlayers });
  }

  return advanceTurn(state);
}

function handleSkipEffect(state: GameState, playerId: string): GameState {
  if (!state.pendingEffect) throw new Error('No effect pending');
  if (state.pendingEffect.playerId !== playerId) throw new Error('Not your effect');

  return advanceTurn(state);
}

export function checkTimers(state: GameState): GameState {
  if (state.stackingPhaseEnd && Date.now() > state.stackingPhaseEnd) {
    let s: GameState = { ...state, stackingPhaseEnd: null };

    if (s.pendingEffectAfterStack) {
      const pea = s.pendingEffectAfterStack;
      s = {
        ...s,
        pendingEffectAfterStack: null,
        pendingEffect: { type: pea.type, playerId: pea.playerId, card: pea.card },
        turnState: { playerId: pea.playerId, drawnCard: null, drawnFrom: null, phase: 'effect_pending' },
      };
      return s;
    }

    return advanceTurn(s);
  }
  return state;
}

export function getPlayerView(state: GameState, playerId: string): PlayerView {
  const player = state.players.find(p => p.id === playerId);

  const isPeekPhase = state.phase === 'peek';
  const myHand: CardView[] = player
    ? player.hand.map((card, i) => {
        const knownFromPeek = isPeekPhase && (i === 2 || i === 3);
        const known = player.revealedCardIndices.includes(i) || knownFromPeek;
        return { known, card: known ? card : null };
      })
    : [];

  const drawnCard = state.turnState?.playerId === playerId ? state.turnState.drawnCard : null;

  const players: PlayerViewData[] = state.players.map(p => {
    const data: PlayerViewData = {
      id: p.id,
      displayName: p.displayName,
      cardCount: p.hand.length,
      hasCalledCambio: p.hasCalledCambio,
      turnComplete: p.turnComplete,
      roundScore: state.phase === 'scoring' || state.phase === 'finished' ? p.roundScore : null,
    };
    if (state.phase === 'scoring' || state.phase === 'finished') {
      data.hand = p.hand;
    }
    return data;
  });

  let pendingEffectView: PendingEffectView | null = null;
  if (state.pendingEffect && state.pendingEffect.playerId === playerId) {
    const pe = state.pendingEffect;
    if (pe.type === 'peek_own') {
      pendingEffectView = {
        type: pe.type,
        playerId: pe.playerId,
        phase: pe.revealedCard ? 'reveal' : 'select_own',
        revealedCard: pe.revealedCard,
      };
    } else if (pe.type === 'peek_other') {
      pendingEffectView = {
        type: pe.type,
        playerId: pe.playerId,
        phase: pe.revealedCard ? 'reveal' : 'select_other',
        revealedCard: pe.revealedCard,
      };
    } else if (pe.type === 'blind_swap') {
      pendingEffectView = {
        type: pe.type,
        playerId: pe.playerId,
        phase: 'select_both',
      };
    } else if (pe.type === 'peek_swap') {
      let phase: PendingEffectView['phase'] = 'select_own';
      if (pe.selectedOwnIndex !== undefined && pe.selectedOtherPlayerId && pe.revealedOtherCard) {
        phase = 'decide_swap';
      } else if (pe.selectedOwnIndex !== undefined) {
        phase = 'select_other';
      }
      pendingEffectView = {
        type: pe.type,
        playerId: pe.playerId,
        phase,
        revealedOwnCard: pe.revealedOwnCard,
        revealedOtherCard: pe.revealedOtherCard,
      };
    }
  }

  const turnState = state.turnState?.playerId === playerId
    ? state.turnState
    : state.turnState
      ? { ...state.turnState, drawnCard: null }
      : null;

  return {
    id: state.id,
    roomCode: state.roomCode,
    hostId: state.hostId,
    players,
    discardPile: state.discardPile,
    deckSize: state.deck.length,
    currentTurnPlayerId: state.currentTurnPlayerId,
    cambioCallerId: state.cambioCallerId,
    finalRoundPlayersRemaining: state.finalRoundPlayersRemaining,
    phase: state.phase,
    round: state.round,
    cumulativeScores: state.cumulativeScores,
    turnState,
    pendingEffect: pendingEffectView,
    myHand,
    drawnCard,
    turnOrder: state.turnOrder,
    lastAction: state.lastAction,
    stackingPhaseEnd: state.stackingPhaseEnd,
  };
}

export function startNextRound(state: GameState): GameState {
  if (state.phase !== 'scoring') throw new Error('Not in scoring phase');
  return dealCards({
    ...state,
    dealerIndex: (state.dealerIndex + 1) % state.players.length,
    round: state.round + 1,
  });
}
