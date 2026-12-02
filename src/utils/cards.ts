/** Playing-card dressing for the project deck. Pure helpers, no React. */

const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;

export const SUITS = [
  { symbol: "♠", red: false },
  { symbol: "♥", red: true },
  { symbol: "♣", red: false },
  { symbol: "♦", red: true },
] as const;

export interface CardFaceInfo {
  rank: string;
  suit: (typeof SUITS)[number];
}

/** Project #0 is the Ace of Spades, #1 the 2 of Hearts, and so on. */
export function getCardFace(index: number): CardFaceInfo {
  return { rank: RANKS[index % RANKS.length], suit: SUITS[index % SUITS.length] };
}

/** A small, stable tilt per card (degrees) so the dealt hand looks hand-placed. */
export function getTilt(index: number): number {
  const steps = [-3, 2, -1.5, 3, -2, 1.5, -3.5, 2.5, -1, 3.5];
  return steps[index % steps.length];
}

/** "Sigmma | Auckland web design" -> "Sigmma" (first segment of a long OG title). */
export function shortTitle(title: string): string {
  const first = title.split(/\s+[|–—·:-]\s+/)[0]?.trim();
  return first && first.length >= 2 ? first : title;
}
