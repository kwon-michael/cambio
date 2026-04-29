import { v4 as uuidv4 } from 'uuid';
import { Card, Rank, Suit, SpecialEffect } from './types';

const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function getPointValue(rank: Rank, suit: Suit | null): number {
  if (rank === 'Joker') return 0;
  if (rank === 'K' && suit && (suit === 'hearts' || suit === 'diamonds')) return -1;
  if (rank === 'K') return 10;
  if (rank === 'Q' || rank === 'J') return 10;
  if (rank === 'A') return 1;
  return parseInt(rank);
}

function getSpecialEffect(rank: Rank, suit: Suit | null): SpecialEffect {
  if (rank === '7' || rank === '8') return 'peek_own';
  if (rank === '9' || rank === '10') return 'peek_other';
  if (rank === 'J' || rank === 'Q') return 'blind_swap';
  if (rank === 'K' && suit && (suit === 'clubs' || suit === 'spades')) return 'peek_swap';
  return null;
}

export function createDeck(): Card[] {
  const cards: Card[] = [];

  for (const suit of SUITS) {
    for (const rank of RANKS) {
      cards.push({
        id: uuidv4(),
        suit,
        rank,
        pointValue: getPointValue(rank, suit),
        specialEffect: getSpecialEffect(rank, suit),
      });
    }
  }

  cards.push({
    id: uuidv4(),
    suit: null,
    rank: 'Joker',
    pointValue: 0,
    specialEffect: null,
  });
  cards.push({
    id: uuidv4(),
    suit: null,
    rank: 'Joker',
    pointValue: 0,
    specialEffect: null,
  });

  return cards;
}

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function rankMatchesForStick(a: Rank, b: Rank): boolean {
  return a === b;
}
