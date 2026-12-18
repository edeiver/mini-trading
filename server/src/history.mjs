// Seeded, deterministic price history. Pure: no I/O, no clock (the caller passes `now`).
// The shape depends only on symbol + period, so the chart looks the same on every request.

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export const PERIODS = Object.freeze({
  '1D': Object.freeze({ points: 79, spanMs: 6.5 * HOUR_MS, volatility: 0.0015 }),
  '1W': Object.freeze({ points: 35, spanMs: 7 * DAY_MS, volatility: 0.006 }),
  '1M': Object.freeze({ points: 30, spanMs: 30 * DAY_MS, volatility: 0.012 }),
  '1Y': Object.freeze({ points: 52, spanMs: 365 * DAY_MS, volatility: 0.03 }),
});

/** FNV-1a 32-bit hash of a string. */
function hashString(text) {
  let hash = 0x811c9dc5;
  for (const char of text) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** mulberry32 PRNG: returns a function giving floats in [0, 1). */
export function mulberry32(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Log offsets from the current price, built backwards so the last one is exactly 0. */
function randomWalk(random, points, volatility) {
  const offsets = new Array(points).fill(0);
  for (let i = points - 1; i > 0; i -= 1) {
    offsets[i - 1] = offsets[i] - (random() * 2 - 1) * volatility;
  }
  return offsets;
}

/** Shifts the walk linearly so the first offset hits `target` and the last stays 0. */
function bridgeStart(offsets, target) {
  const last = offsets.length - 1;
  const delta = target - offsets[0];
  return offsets.map((offset, i) => offset + delta * (1 - i / last));
}

function assertCents(name, value) {
  if (!Number.isInteger(value) || value < 1) {
    throw new TypeError(`${name} must be a positive integer (cents), got ${value}`);
  }
}

/** The 1D anchors (open first, price last) only survive the clamp if both sit inside [low, high]. */
function assertDayRange({ priceCents, openCents, lowCents, highCents }) {
  assertCents('openCents', openCents);
  assertCents('lowCents', lowCents);
  assertCents('highCents', highCents);
  if (lowCents > Math.min(openCents, priceCents) || highCents < Math.max(openCents, priceCents)) {
    throw new RangeError(`open and price must be within [${lowCents}, ${highCents}]`);
  }
}

/**
 * @param {{ symbol: string, period: string, priceCents: number, now: number,
 *   openCents?: number, lowCents?: number, highCents?: number }} input
 *   openCents, lowCents and highCents are required for 1D.
 * @returns {{ t: number, priceCents: number }[]} oldest first; the last point is `now` at `priceCents`.
 */
export function buildHistory({ symbol, period, priceCents, now, openCents, lowCents, highCents }) {
  const config = PERIODS[period];
  if (!config) throw new RangeError(`Unknown period: ${period}`);
  assertCents('priceCents', priceCents);
  if (!Number.isSafeInteger(now)) throw new TypeError(`now must be an integer (ms epoch), got ${now}`);

  const isIntraday = period === '1D';
  if (isIntraday) assertDayRange({ priceCents, openCents, lowCents, highCents });

  const random = mulberry32(hashString(`${symbol}:${period}`));
  const walk = randomWalk(random, config.points, config.volatility);
  const offsets = isIntraday ? bridgeStart(walk, Math.log(openCents / priceCents)) : walk;
  const last = config.points - 1;

  return offsets.map((offset, i) => {
    const raw = Math.max(1, Math.round(priceCents * Math.exp(offset)));
    const cents = isIntraday ? Math.min(highCents, Math.max(lowCents, raw)) : raw;
    const t = now - config.spanMs + Math.round((i * config.spanMs) / last);
    return { t, priceCents: cents };
  });
}
