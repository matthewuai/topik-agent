// FSRS-5 spaced-repetition scheduler (pure, no I/O).
// Formulas follow the open-spaced-repetition FSRS-5 reference (default weights, 90 % retention).
// States: 0 new, 1 learning, 2 review, 3 relearning — same codes as vocabulary_cards.state.

export const Rating = { Again: 1, Hard: 2, Good: 3, Easy: 4 } as const;
export type Rating = (typeof Rating)[keyof typeof Rating];
export const State = { New: 0, Learning: 1, Review: 2, Relearning: 3 } as const;
export type State = (typeof State)[keyof typeof State];

export type CardState = {
  dueAt: Date;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  state: State;
  lastReviewAt: Date | null;
};

export type ReviewOutcome = {
  card: CardState;
  elapsedDays: number;
  scheduledDays: number;
};

export const DEFAULT_WEIGHTS = [
  0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605,
  2.2698, 0.2315, 2.9898, 0.51655, 0.6621,
] as const;

const DECAY = -0.5;
const FACTOR = 19 / 81; // so that R(S, S) = 0.9
const MINUTE = 60_000;
const DAY = 86_400_000;

export type FsrsOptions = { desiredRetention?: number; maximumIntervalDays?: number; weights?: readonly number[] };

function w(weights: readonly number[], i: number): number {
  const v = weights[i];
  if (v === undefined) throw new Error(`missing FSRS weight ${i}`);
  return v;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function newCard(now: Date): CardState {
  return { dueAt: now, stability: 0, difficulty: 0, reps: 0, lapses: 0, state: State.New, lastReviewAt: null };
}

/** Probability of recall after `elapsedDays` for stability `s`. */
export function retrievability(elapsedDays: number, s: number): number {
  if (s <= 0) return 0;
  return Math.pow(1 + (FACTOR * Math.max(0, elapsedDays)) / s, DECAY);
}

/** Interval in whole days that brings retrievability down to `desiredRetention`. */
export function nextIntervalDays(s: number, desiredRetention = 0.9, maximumIntervalDays = 365 * 3): number {
  const raw = (s / FACTOR) * (Math.pow(desiredRetention, 1 / DECAY) - 1);
  return clamp(Math.round(raw), 1, maximumIntervalDays);
}

function initStability(W: readonly number[], g: Rating): number {
  return Math.max(w(W, g - 1), 0.1);
}

function initDifficulty(W: readonly number[], g: Rating): number {
  return clamp(w(W, 4) - Math.exp(w(W, 5) * (g - 1)) + 1, 1, 10);
}

function nextDifficulty(W: readonly number[], d: number, g: Rating): number {
  const delta = -w(W, 6) * (g - 3);
  const damped = d + (delta * (10 - d)) / 9; // FSRS-5 linear damping
  const reverted = w(W, 7) * initDifficulty(W, Rating.Easy) + (1 - w(W, 7)) * damped; // mean reversion
  return clamp(reverted, 1, 10);
}

function recallStability(W: readonly number[], d: number, s: number, r: number, g: Rating): number {
  const hardPenalty = g === Rating.Hard ? w(W, 15) : 1;
  const easyBonus = g === Rating.Easy ? w(W, 16) : 1;
  return (
    s *
    (Math.exp(w(W, 8)) * (11 - d) * Math.pow(s, -w(W, 9)) * (Math.exp(w(W, 10) * (1 - r)) - 1) * hardPenalty * easyBonus +
      1)
  );
}

function forgetStability(W: readonly number[], d: number, s: number, r: number): number {
  const sf = w(W, 11) * Math.pow(d, -w(W, 12)) * (Math.pow(s + 1, w(W, 13)) - 1) * Math.exp(w(W, 14) * (1 - r));
  return Math.min(sf, s);
}

function shortTermStability(W: readonly number[], s: number, g: Rating): number {
  return s * Math.exp(w(W, 17) * (g - 3 + w(W, 18)));
}

/**
 * Applies one rating. Learning and relearning use short steps in minutes; graduating cards and
 * review cards get day intervals from FSRS. Hard ≤ Good ≤ Easy is guaranteed for review cards.
 */
export function review(card: CardState, rating: Rating, now: Date, opts: FsrsOptions = {}): ReviewOutcome {
  const W = opts.weights ?? DEFAULT_WEIGHTS;
  const retention = opts.desiredRetention ?? 0.9;
  const maxIvl = opts.maximumIntervalDays ?? 365 * 3;
  const elapsedDays = card.lastReviewAt ? Math.max(0, (now.getTime() - card.lastReviewAt.getTime()) / DAY) : 0;

  let { stability, difficulty, lapses, state } = card;
  let dueAt: Date;
  let scheduledDays = 0;

  const inMinutes = (m: number) => new Date(now.getTime() + m * MINUTE);
  const inDays = (d: number) => new Date(now.getTime() + d * DAY);

  if (state === State.New) {
    stability = initStability(W, rating);
    difficulty = initDifficulty(W, rating);
    if (rating === Rating.Easy) {
      state = State.Review;
      scheduledDays = nextIntervalDays(stability, retention, maxIvl);
      dueAt = inDays(scheduledDays);
    } else {
      state = State.Learning;
      dueAt = inMinutes(rating === Rating.Again ? 1 : rating === Rating.Hard ? 5 : 10);
    }
  } else if (state === State.Learning || state === State.Relearning) {
    stability = shortTermStability(W, stability, rating);
    difficulty = nextDifficulty(W, difficulty, rating);
    if (rating === Rating.Again) {
      dueAt = inMinutes(5);
    } else if (rating === Rating.Hard) {
      dueAt = inMinutes(10);
    } else {
      state = State.Review;
      scheduledDays = nextIntervalDays(stability, retention, maxIvl) + (rating === Rating.Easy ? 1 : 0);
      dueAt = inDays(scheduledDays);
    }
  } else {
    const r = retrievability(elapsedDays, stability);
    difficulty = nextDifficulty(W, card.difficulty, rating);
    if (rating === Rating.Again) {
      stability = forgetStability(W, card.difficulty, card.stability, r);
      lapses += 1;
      state = State.Relearning;
      dueAt = inMinutes(10);
    } else {
      const sHard = recallStability(W, card.difficulty, card.stability, r, Rating.Hard);
      const sGood = recallStability(W, card.difficulty, card.stability, r, Rating.Good);
      const sEasy = recallStability(W, card.difficulty, card.stability, r, Rating.Easy);
      let iHard = nextIntervalDays(sHard, retention, maxIvl);
      let iGood = nextIntervalDays(sGood, retention, maxIvl);
      let iEasy = nextIntervalDays(sEasy, retention, maxIvl);
      iHard = Math.min(iHard, iGood);
      iGood = Math.max(iGood, iHard + 1);
      iEasy = Math.max(iEasy, iGood + 1);
      stability = rating === Rating.Hard ? sHard : rating === Rating.Good ? sGood : sEasy;
      scheduledDays = Math.min(maxIvl, rating === Rating.Hard ? iHard : rating === Rating.Good ? iGood : iEasy);
      dueAt = inDays(scheduledDays);
    }
  }

  return {
    card: { dueAt, stability, difficulty, reps: card.reps + 1, lapses, state, lastReviewAt: now },
    elapsedDays,
    scheduledDays,
  };
}
