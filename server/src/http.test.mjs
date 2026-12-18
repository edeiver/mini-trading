import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, describe, it } from 'node:test';

import { mulberry32, PERIODS } from './history.mjs';
import { createApp } from './http.mjs';
import { createMarket } from './market.mjs';

const stocks = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'));
const NOW = Date.UTC(2026, 11, 18, 21, 0, 0);
const aapl = stocks.find((stock) => stock.symbol === 'AAPL');

let server;
let base;

function listen(app) {
  return new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
}

async function get(path) {
  const response = await fetch(base + path);
  return { response, body: await response.json() };
}

function assertError({ response, body }, status, code) {
  assert.equal(response.status, status);
  assert.match(response.headers.get('content-type'), /application\/json/);
  assert.equal(body.error.code, code);
  assert.equal(typeof body.error.message, 'string');
  assert.ok(body.error.message.length > 0);
}

before(async () => {
  server = await listen(createApp({ stocks, now: () => NOW, market: createMarket({ stocks, random: mulberry32(1) }) }));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

describe('GET /stocks', () => {
  it('returns the seeded list inside a "stocks" array with list fields only', async () => {
    const { response, body } = await get('/stocks');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /application\/json/);
    assert.equal(body.stocks.length, 8);
    assert.deepEqual(Object.keys(body.stocks[0]), ['symbol', 'name', 'exchange', 'priceCents', 'prevCloseCents']);
    assert.ok(body.stocks.every((stock) => Number.isInteger(stock.priceCents)));
  });
});

describe('GET /stocks/:symbol', () => {
  it('returns the full stock', async () => {
    const { response, body } = await get('/stocks/AAPL');
    assert.equal(response.status, 200);
    assert.deepEqual(body, aapl);
  });

  it('is case-insensitive and supports symbols with a dot', async () => {
    assert.equal((await get('/stocks/aapl')).body.symbol, 'AAPL');
    assert.equal((await get('/stocks/BRK.B')).body.symbol, 'BRK.B');
  });

  it('returns 404 STOCK_NOT_FOUND for an unknown symbol', async () => {
    assertError(await get('/stocks/NOPE'), 404, 'STOCK_NOT_FOUND');
  });
});

describe('GET /stocks/:symbol/history', () => {
  it('returns the points for every period, ending at now on the current price', async () => {
    for (const [period, { points }] of Object.entries(PERIODS)) {
      const { response, body } = await get(`/stocks/AAPL/history?period=${period}`);
      assert.equal(response.status, 200, period);
      assert.equal(body.symbol, 'AAPL');
      assert.equal(body.period, period);
      assert.equal(body.points.length, points, period);
      assert.deepEqual(body.points.at(-1), { t: NOW, priceCents: aapl.priceCents }, period);
    }
  });

  it('is deterministic across calls', async () => {
    const first = await get('/stocks/MSFT/history?period=1M');
    const second = await get('/stocks/MSFT/history?period=1M');
    assert.deepEqual(first.body, second.body);
  });

  it('returns 400 INVALID_PERIOD for a missing, unknown, lowercase, inherited or repeated period', async () => {
    const paths = ['', '?period=', '?period=5Y', '?period=1d', '?period=constructor', '?period=1D&period=1W'];
    for (const query of paths) {
      assertError(await get(`/stocks/AAPL/history${query}`), 400, 'INVALID_PERIOD');
    }
  });

  it('returns 404 for an unknown symbol, even with a bad period', async () => {
    assertError(await get('/stocks/NOPE/history?period=1D'), 404, 'STOCK_NOT_FOUND');
    assertError(await get('/stocks/NOPE/history?period=5Y'), 404, 'STOCK_NOT_FOUND');
  });
});

describe('live prices', () => {
  let liveServer;
  let liveBase;
  let market;

  before(async () => {
    market = createMarket({ stocks, random: mulberry32(2) });
    liveServer = await listen(createApp({ stocks, now: () => NOW, market }));
    liveBase = `http://127.0.0.1:${liveServer.address().port}`;
  });

  after(() => new Promise((resolve) => liveServer.close(resolve)));

  async function liveGet(path) {
    const response = await fetch(liveBase + path);
    return { response, body: await response.json() };
  }

  it('returns the market price on the list and on the detail', async () => {
    for (let i = 0; i < 50; i += 1) market.tick(i);
    const { priceCents, highCents, lowCents } = market.snapshot('AAPL');
    assert.notEqual(priceCents, aapl.priceCents);
    const list = await liveGet('/stocks');
    assert.equal(list.body.stocks.find((stock) => stock.symbol === 'AAPL').priceCents, priceCents);
    const detail = await liveGet('/stocks/AAPL');
    assert.deepEqual(detail.body, { ...aapl, priceCents, highCents, lowCents });
  });

  it('ends every history period on the live price, even after many ticks', async () => {
    for (let i = 0; i < 5000; i += 1) market.tick(i);
    const { priceCents } = market.snapshot('AAPL');
    for (const period of Object.keys(PERIODS)) {
      const { response, body } = await liveGet(`/stocks/AAPL/history?period=${period}`);
      assert.equal(response.status, 200);
      assert.equal(body.points.at(-1).priceCents, priceCents);
    }
  });
});

describe('errors', () => {
  it('returns a JSON 404 for an unknown route', async () => {
    assertError(await get('/nope'), 404, 'ROUTE_NOT_FOUND');
    assertError(await get('/stocks/AAPL/other'), 404, 'ROUTE_NOT_FOUND');
  });

  it('returns a JSON 400 BAD_REQUEST for a malformed URL instead of a 500', async () => {
    assertError(await get('/stocks/%E0%A4%A'), 400, 'BAD_REQUEST');
  });

  it('returns a JSON 500 without leaking the internal message', async () => {
    const broken = [{ ...aapl, priceCents: 0 }];
    const instance = await listen(createApp({ stocks: broken, now: () => NOW, market: createMarket({ stocks: broken, random: mulberry32(1) }) }));
    const originalError = console.error;
    console.error = () => {};
    try {
      const response = await fetch(`http://127.0.0.1:${instance.address().port}/stocks/AAPL/history?period=1W`);
      const body = await response.json();
      assert.equal(response.status, 500);
      assert.equal(body.error.code, 'INTERNAL_ERROR');
      assert.doesNotMatch(body.error.message, /priceCents/);
    } finally {
      console.error = originalError;
      await new Promise((resolve) => instance.close(resolve));
    }
  });
});
