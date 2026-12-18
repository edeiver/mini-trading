import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { afterEach, describe, it } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import { WebSocket } from 'ws';

import { createMarket } from './market.mjs';
import { createWebSocketServer, MAX_PAYLOAD_BYTES } from './ws.mjs';

const stocks = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'));
const FAST = 40;
const NOW = Date.UTC(2026, 11, 18, 21, 0, 0);

const cleanups = [];
afterEach(async () => {
  while (cleanups.length > 0) await cleanups.pop()();
});

/** Real HTTP server on port 0 with the WS endpoint attached. */
async function start(options = {}) {
  const market = createMarket({ stocks, random: Math.random });
  const ticks = { count: 0 };
  const counted = {
    snapshot: market.snapshot,
    tick: (t) => {
      ticks.count += 1;
      return market.tick(t);
    },
  };
  const server = createServer();
  const ws = createWebSocketServer({ server, market: counted, now: () => NOW, intervalMs: FAST, ...options });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const stop = () => {
    ws.close();
    return new Promise((resolve) => server.close(resolve));
  };
  cleanups.push(stop);
  return { url: `ws://127.0.0.1:${server.address().port}/ws`, ws, ticks };
}

/** Connected client that records every JSON message it receives. */
async function connect(url, options) {
  const socket = new WebSocket(url, options);
  const messages = [];
  socket.on('message', (raw) => messages.push(JSON.parse(raw.toString())));
  await new Promise((resolve, reject) => {
    socket.once('open', resolve);
    socket.once('error', reject);
  });
  cleanups.push(() => socket.terminate());
  const send = (payload) => socket.send(typeof payload === 'string' ? payload : JSON.stringify(payload));
  return { socket, messages, send };
}

const subscribe = (symbols) => ({ type: 'subscribe', symbols });
const unsubscribe = (symbols) => ({ type: 'unsubscribe', symbols });

describe('WS /ws ticks', () => {
  it('sends AAPL ticks, with the tick shape, and nothing else to a client subscribed to AAPL', async () => {
    const { url } = await start();
    const client = await connect(url);
    client.send(subscribe(['AAPL']));
    await sleep(FAST * 5);
    assert.ok(client.messages.length >= 3);
    for (const message of client.messages) {
      assert.deepEqual(Object.keys(message), ['type', 'symbol', 'priceCents', 't']);
      assert.equal(message.type, 'tick');
      assert.equal(message.symbol, 'AAPL');
      assert.ok(Number.isInteger(message.priceCents) && message.priceCents > 0);
      assert.equal(message.t, NOW);
    }
  });

  it('sends each client only its own symbols', async () => {
    const { url } = await start();
    const first = await connect(url);
    const second = await connect(url);
    const idle = await connect(url);
    first.send(subscribe(['AAPL']));
    second.send(subscribe(['MSFT', 'NVDA']));
    await sleep(FAST * 5);
    assert.deepEqual(new Set(first.messages.map((m) => m.symbol)), new Set(['AAPL']));
    assert.deepEqual(new Set(second.messages.map((m) => m.symbol)), new Set(['MSFT', 'NVDA']));
    assert.equal(idle.messages.length, 0);
  });

  it('stops sending after unsubscribe', async () => {
    const { url } = await start();
    const client = await connect(url);
    client.send(subscribe(['AAPL']));
    await sleep(FAST * 3);
    client.send(unsubscribe(['AAPL']));
    await sleep(FAST);
    const seen = client.messages.length;
    assert.ok(seen > 0);
    await sleep(FAST * 4);
    assert.equal(client.messages.length, seen);
  });

  it('normalizes symbols like REST: "aapl" subscribes, ticks carry "AAPL", "aApL" unsubscribes', async () => {
    const { url } = await start();
    const client = await connect(url);
    client.send(subscribe(['aapl']));
    await sleep(FAST * 4);
    assert.ok(client.messages.length > 0);
    assert.ok(client.messages.every((m) => m.symbol === 'AAPL'));
    client.send(unsubscribe(['aApL']));
    await sleep(FAST);
    const seen = client.messages.length;
    await sleep(FAST * 4);
    assert.equal(client.messages.length, seen);
  });

  it('sends about one tick per second with the default interval', async () => {
    const { url } = await start({ intervalMs: undefined });
    const client = await connect(url);
    client.send(subscribe(['AAPL']));
    await sleep(2300);
    // Ticks land at about 1 s and 2 s; allow one of margin each way for a loaded CI runner.
    assert.ok(client.messages.length >= 1 && client.messages.length <= 3);
  });
});

describe('WS /ws errors', () => {
  const cases = [
    ['bad JSON', 'not json', 'BAD_JSON'],
    ['JSON null', 'null', 'BAD_MESSAGE'],
    ['unknown type', { type: 'hello', symbols: ['AAPL'] }, 'BAD_MESSAGE'],
    ['symbols is not an array', { type: 'subscribe', symbols: 'AAPL' }, 'BAD_MESSAGE'],
    ['a symbol is not a string', { type: 'subscribe', symbols: [1] }, 'BAD_MESSAGE'],
    ['unknown symbol', { type: 'subscribe', symbols: ['NOPE'] }, 'UNKNOWN_SYMBOL'],
    ['"constructor" as a symbol', { type: 'subscribe', symbols: ['constructor'] }, 'UNKNOWN_SYMBOL'],
  ];

  for (const [name, payload, code] of cases) {
    it(`replies with an error and keeps the socket open: ${name}`, async () => {
      const { url } = await start({ intervalMs: 10000 });
      const client = await connect(url);
      client.send(payload);
      await sleep(FAST * 2);
      assert.equal(client.messages.length, 1);
      assert.equal(client.messages[0].type, 'error');
      assert.equal(client.messages[0].code, code);
      assert.equal(typeof client.messages[0].message, 'string');
      assert.equal(client.socket.readyState, WebSocket.OPEN);
    });
  }

  it('still serves the valid symbols of a message that also has an unknown one', async () => {
    const { url } = await start();
    const client = await connect(url);
    client.send(subscribe(['AAPL', 'NOPE']));
    await sleep(FAST * 4);
    assert.equal(client.messages[0].code, 'UNKNOWN_SYMBOL');
    assert.ok(client.messages.some((m) => m.type === 'tick' && m.symbol === 'AAPL'));
  });

  it('closes only the socket that sends a message over the size limit', async () => {
    const { url } = await start();
    const abuser = await connect(url);
    const other = await connect(url);
    other.send(subscribe(['AAPL']));
    const closed = new Promise((resolve) => abuser.socket.once('close', resolve));
    abuser.send('x'.repeat(MAX_PAYLOAD_BYTES + 1));
    assert.equal(await closed, 1009);
    const seen = other.messages.length;
    await sleep(FAST * 4);
    assert.ok(other.messages.length > seen);
  });
});

describe('WS /ws lifecycle', () => {
  it('terminates a client that does not answer pings', async () => {
    const { url } = await start({ pingMs: FAST });
    const deaf = await connect(url, { autoPong: false });
    const alive = await connect(url);
    const closed = new Promise((resolve) => deaf.socket.once('close', resolve));
    await closed;
    assert.equal(alive.socket.readyState, WebSocket.OPEN);
  });

  it('keeps serving other clients when a subscribed client disconnects', async () => {
    const { url } = await start();
    const leaver = await connect(url);
    const stayer = await connect(url);
    leaver.send(subscribe(['AAPL']));
    stayer.send(subscribe(['AAPL']));
    await sleep(FAST * 2);
    const closed = new Promise((resolve) => leaver.socket.once('close', resolve));
    leaver.socket.terminate();
    await closed;
    const seen = stayer.messages.length;
    await sleep(FAST * 4);
    assert.ok(stayer.messages.length > seen);
    const late = await connect(url);
    late.send(subscribe(['AAPL']));
    await sleep(FAST * 3);
    assert.ok(late.messages.some((m) => m.type === 'tick'));
  });

  it('stops the timers on close', async () => {
    const { url, ws, ticks } = await start();
    const client = await connect(url);
    client.send(subscribe(['AAPL']));
    await sleep(FAST * 3);
    ws.close();
    const seen = ticks.count;
    assert.ok(seen > 0);
    await sleep(FAST * 4);
    assert.equal(ticks.count, seen);
  });
});
