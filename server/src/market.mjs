// Simulated market: a bounded random walk in integer cents. Pure: no clock and no I/O
// (the caller passes `random` and the tick time `t`).

/** A price never leaves ±BAND_PCT of the previous close. */
export const BAND_PCT = 0.05;
/** Largest move of one tick, as a fraction of the current price. */
export const STEP_PCT = 0.001;

function bandOf(prevCloseCents) {
  return {
    min: Math.max(1, Math.floor(prevCloseCents * (1 - BAND_PCT))),
    max: Math.ceil(prevCloseCents * (1 + BAND_PCT)),
  };
}

/**
 * @param {{ stocks: { symbol: string, prevCloseCents: number, priceCents: number,
 *   highCents: number, lowCents: number }[], random: () => number }} input
 */
export function createMarket({ stocks, random }) {
  const state = new Map(
    stocks.map(({ symbol, prevCloseCents, priceCents, highCents, lowCents }) => [
      symbol,
      { priceCents, highCents, lowCents, ...bandOf(prevCloseCents) },
    ]),
  );

  function move(quote) {
    const step = Math.round(quote.priceCents * STEP_PCT * (random() * 2 - 1));
    quote.priceCents = Math.min(quote.max, Math.max(quote.min, quote.priceCents + step));
    quote.highCents = Math.max(quote.highCents, quote.priceCents);
    quote.lowCents = Math.min(quote.lowCents, quote.priceCents);
  }

  return {
    /** Moves every price once; `t` is the tick time (ms epoch). */
    tick(t) {
      return [...state].map(([symbol, quote]) => {
        move(quote);
        return { symbol, priceCents: quote.priceCents, t };
      });
    },
    /** Copy of the current quote, or `undefined` for an unknown symbol. */
    snapshot(symbol) {
      const quote = state.get(symbol);
      if (!quote) return undefined;
      const { priceCents, highCents, lowCents } = quote;
      return { priceCents, highCents, lowCents };
    },
  };
}
