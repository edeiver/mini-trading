import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { mulberry32 } from './history.mjs';
import { BAND_PCT, createMarket } from './market.mjs';

const stocks = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'));
const TICKS = 10_000;

function run(seed, ticks, onTick) {
  const market = createMarket({ stocks, random: mulberry32(seed) });
  for (let i = 0; i < ticks; i += 1) onTick(market.tick(i), market);
  return market;
}

describe('createMarket', () => {
  it('starts from the seed quote', () => {
    const market = createMarket({ stocks, random: mulberry32(1) });
    const { priceCents, highCents, lowCents } = stocks[0];
    assert.deepEqual(market.snapshot(stocks[0].symbol), { priceCents, highCents, lowCents });
    assert.equal(market.snapshot('NOPE'), undefined);
  });

  it('keeps every price an integer above zero and inside the band', () => {
    const prevClose = new Map(stocks.map((stock) => [stock.symbol, stock.prevCloseCents]));
    run(7, TICKS, (ticks) => {
      for (const { symbol, priceCents } of ticks) {
        const base = prevClose.get(symbol);
        assert.ok(Number.isInteger(priceCents) && priceCents > 0);
        assert.ok(priceCents >= Math.floor(base * (1 - BAND_PCT)) && priceCents <= Math.ceil(base * (1 + BAND_PCT)));
      }
    });
  });

  it('moves the price and keeps low <= price <= high, with the range only widening', () => {
    const first = stocks[0];
    let previous = { highCents: first.highCents, lowCents: first.lowCents };
    let moved = false;
    run(3, TICKS, (ticks, market) => {
      const quote = market.snapshot(first.symbol);
      moved ||= quote.priceCents !== first.priceCents;
      assert.ok(quote.lowCents <= quote.priceCents && quote.priceCents <= quote.highCents);
      assert.ok(quote.highCents >= previous.highCents && quote.lowCents <= previous.lowCents);
      previous = quote;
    });
    assert.ok(moved);
  });

  it('returns one tick per stock carrying the time it was given', () => {
    const market = createMarket({ stocks, random: mulberry32(5) });
    const ticks = market.tick(1234);
    assert.equal(ticks.length, stocks.length);
    assert.ok(ticks.every((tick) => tick.t === 1234));
    assert.deepEqual(ticks.map((tick) => tick.symbol), stocks.map((stock) => stock.symbol));
  });

  it('is deterministic for a seed and does not mutate the seed stocks', () => {
    const before = JSON.stringify(stocks);
    const a = run(9, 100, () => {}).snapshot('AAPL');
    const b = run(9, 100, () => {}).snapshot('AAPL');
    assert.deepEqual(a, b);
    assert.equal(JSON.stringify(stocks), before);
  });
});
