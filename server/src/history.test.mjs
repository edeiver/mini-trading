import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { buildHistory, PERIODS } from './history.mjs';

const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'));
const NOW = Date.UTC(2026, 11, 18, 21, 0, 0);
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const aapl = seed.find((stock) => stock.symbol === 'AAPL');

function historyFor(stock, period) {
  const { symbol, priceCents, openCents, lowCents, highCents } = stock;
  return buildHistory({ symbol, period, priceCents, openCents, lowCents, highCents, now: NOW });
}

describe('buildHistory', () => {
  it('is deterministic for the same inputs', () => {
    for (const period of Object.keys(PERIODS)) {
      assert.deepEqual(historyFor(aapl, period), historyFor(aapl, period));
    }
  });

  it('gives different shapes for different symbols', () => {
    const other = { ...aapl, symbol: 'MSFT' };
    assert.notDeepEqual(historyFor(aapl, '1Y'), historyFor(other, '1Y'));
  });

  it('returns the right count, increasing time and ends at now on the current price', () => {
    for (const [period, { points }] of Object.entries(PERIODS)) {
      const history = historyFor(aapl, period);
      assert.equal(history.length, points, period);
      for (let i = 1; i < history.length; i += 1) {
        assert.ok(history[i].t > history[i - 1].t, `${period} t increases at ${i}`);
      }
      assert.equal(history.at(-1).t, NOW, period);
      assert.equal(history.at(-1).priceCents, aapl.priceCents, period);
    }
  });

  it('covers the full time range of each period', () => {
    const expectedSpan = { '1D': 6.5 * HOUR_MS, '1W': 7 * DAY_MS, '1M': 30 * DAY_MS, '1Y': 365 * DAY_MS };
    for (const [period, span] of Object.entries(expectedSpan)) {
      const history = historyFor(aapl, period);
      assert.equal(history.at(-1).t - history[0].t, span, period);
    }
  });

  it('only returns positive integer cents, even for a 1-cent stock over 1Y', () => {
    const penny = buildHistory({ symbol: 'PENNY', period: '1Y', priceCents: 1, now: NOW });
    for (const stock of [...seed.map((s) => historyFor(s, '1Y')), penny]) {
      for (const point of stock) {
        assert.ok(Number.isInteger(point.priceCents) && point.priceCents > 0, `${point.priceCents}`);
      }
    }
  });

  it('starts the 1D series at the open price', () => {
    for (const stock of seed) {
      assert.equal(historyFor(stock, '1D')[0].priceCents, stock.openCents, stock.symbol);
    }
  });

  it('keeps every 1D point between the day low and high', () => {
    const narrow = { ...aapl, symbol: 'NARROW', openCents: 10000, priceCents: 10002, lowCents: 9999, highCents: 10003 };
    for (const stock of [...seed, narrow]) {
      for (const point of historyFor(stock, '1D')) {
        assert.ok(point.priceCents >= stock.lowCents, `${stock.symbol} ${point.priceCents} < low`);
        assert.ok(point.priceCents <= stock.highCents, `${stock.symbol} ${point.priceCents} > high`);
      }
    }
  });

  it('throws on an unknown period', () => {
    assert.throws(() => historyFor(aapl, '5Y'), RangeError);
  });

  it('throws when 1D is missing the day range', () => {
    assert.throws(() => buildHistory({ symbol: 'AAPL', period: '1D', priceCents: 19428, now: NOW }), TypeError);
  });

  it('throws when open or price is outside the 1D day range', () => {
    assert.throws(() => historyFor({ ...aapl, priceCents: aapl.highCents + 1 }, '1D'), RangeError);
    assert.throws(() => historyFor({ ...aapl, openCents: aapl.lowCents - 1 }, '1D'), RangeError);
  });

  it('throws on non-integer cents or time', () => {
    for (const priceCents of [0, 194.28, '19428']) {
      assert.throws(() => buildHistory({ symbol: 'AAPL', period: '1Y', priceCents, now: NOW }), TypeError);
    }
    assert.throws(() => buildHistory({ symbol: 'AAPL', period: '1Y', priceCents: 19428, now: 1.5 }), TypeError);
  });

  it('gives different shapes for different periods of the same symbol', () => {
    const shape = (period) => historyFor(aapl, period).slice(-30).map((point) => point.priceCents);
    assert.notDeepEqual(shape('1W'), shape('1M'));
  });

  it('keeps the same shape across code changes (golden values)', () => {
    const history = buildHistory({ symbol: 'AAPL', period: '1Y', priceCents: 19428, now: 0 });
    assert.deepEqual([history[0].priceCents, history[25].priceCents, history.at(-1).priceCents], [19474, 19439, 19428]);
  });
});

describe('seed', () => {
  const centsFields = ['priceCents', 'prevCloseCents', 'openCents', 'highCents', 'lowCents', 'marketCapCents'];

  it('has 8 unique symbols with integer cents and a consistent day range', () => {
    assert.equal(seed.length, 8);
    assert.equal(new Set(seed.map((stock) => stock.symbol)).size, 8);
    for (const stock of seed) {
      for (const field of centsFields) {
        assert.ok(Number.isSafeInteger(stock[field]) && stock[field] > 0, `${stock.symbol}.${field}`);
      }
      assert.ok(stock.lowCents <= Math.min(stock.openCents, stock.priceCents), stock.symbol);
      assert.ok(stock.highCents >= Math.max(stock.openCents, stock.priceCents), stock.symbol);
    }
  });

  it('matches the % change shown in the stock list screenshot', () => {
    const expectedBasisPoints = { AAPL: 184, MSFT: 92, NVDA: -115, AMZN: 231, GOOGL: -48, META: 64, TSLA: -207, 'BRK.B': 35 };
    for (const stock of seed) {
      const change = stock.priceCents - stock.prevCloseCents;
      const basisPoints = Math.round((change * 10000) / stock.prevCloseCents);
      assert.equal(basisPoints, expectedBasisPoints[stock.symbol], stock.symbol);
    }
  });

  it('matches the AAPL detail screenshot', () => {
    assert.equal(aapl.priceCents - aapl.prevCloseCents, 351);
    assert.equal(aapl.openCents, 19077);
    assert.equal(aapl.highCents, 19510);
    assert.equal(aapl.lowCents, 18994);
    assert.equal(aapl.marketCapCents, 296000000000000);
  });
});
