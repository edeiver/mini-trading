import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { Tick } from './messages';
import { backoffDelay, createSocketClient, type ConnectionStatus } from './socketClient';
import type { TransportHandlers } from './transport';

// A transport the test drives by hand: it records what the client sends and closes.
type FakeTransport = { url: string; handlers: TransportHandlers; sent: string[]; closed: boolean };

function setup(random: () => number = () => 0) {
  const transports: FakeTransport[] = [];
  const client = createSocketClient({
    createTransport: (url, handlers) => {
      const fake: FakeTransport = { url, handlers, sent: [], closed: false };
      transports.push(fake);
      return {
        send: (text) => fake.sent.push(text),
        close: () => {
          fake.closed = true;
        },
      };
    },
    getUrl: () => 'ws://host:3000/ws',
    random,
  });
  const statuses: ConnectionStatus[] = [];
  const batches: Tick[][] = [];
  client.onStatus((status) => statuses.push(status));
  client.onBatch((batch) => batches.push(batch));
  const last = () => transports[transports.length - 1];
  const tick = (symbol: string, priceCents: number) =>
    last().handlers.onMessage(JSON.stringify({ type: 'tick', symbol, priceCents, t: 1 }));
  return { client, transports, statuses, batches, last, tick };
}

const messages = (fake: FakeTransport) => fake.sent.map((text) => JSON.parse(text));

describe('backoffDelay', () => {
  it('doubles from 1 s and stops at 30 s (no jitter: random = 1 gives the ceiling)', () => {
    const delays = [0, 1, 2, 3, 4, 5, 6].map((attempt) => backoffDelay(attempt, () => 1));
    expect(delays).toEqual([1000, 2000, 4000, 8000, 16000, 30000, 30000]);
  });

  it('keeps jitter between half the ceiling and the ceiling', () => {
    expect(backoffDelay(2, () => 0)).toBe(2000);
    expect(backoffDelay(2, () => 0.5)).toBe(3000);
  });
});

describe('socket client', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  describe('counted subscriptions', () => {
    it('asks the server on the first user and drops on the last one', () => {
      const { client, last } = setup();
      client.connect();
      last().handlers.onOpen();
      const first = client.subscribe('AAPL');
      const second = client.subscribe('AAPL');
      first();
      expect(messages(last())).toEqual([{ type: 'subscribe', symbols: ['AAPL'] }]);
      second();
      expect(messages(last()).at(-1)).toEqual({ type: 'unsubscribe', symbols: ['AAPL'] });
    });

    it('counts a release once even if it is called twice', () => {
      const { client, last } = setup();
      client.connect();
      last().handlers.onOpen();
      const first = client.subscribe('AAPL');
      client.subscribe('AAPL');
      first();
      first();
      expect(messages(last()).some(({ type }) => type === 'unsubscribe')).toBe(false);
    });

    it('sends what was subscribed before the socket opened, and again after a reconnect', () => {
      const { client, transports, last } = setup();
      client.subscribe('AAPL');
      client.subscribe('MSFT');
      client.connect();
      last().handlers.onOpen();
      expect(messages(last())).toEqual([{ type: 'subscribe', symbols: ['AAPL', 'MSFT'] }]);

      last().handlers.onClose();
      jest.advanceTimersByTime(1000);
      last().handlers.onOpen();
      expect(transports).toHaveLength(2);
      expect(messages(last())).toEqual([{ type: 'subscribe', symbols: ['AAPL', 'MSFT'] }]);
    });
  });

  it('delivers the ticks of one flush as one batch, the last price of each symbol', () => {
    const { client, batches, last, tick } = setup();
    client.connect();
    last().handlers.onOpen();
    tick('AAPL', 100);
    tick('MSFT', 200);
    tick('AAPL', 101);
    expect(batches).toHaveLength(0);
    jest.advanceTimersByTime(100);
    expect(batches).toEqual([
      [
        { symbol: 'AAPL', priceCents: 101, t: 1 },
        { symbol: 'MSFT', priceCents: 200, t: 1 },
      ],
    ]);
  });

  it('ignores errors, bad JSON and shapes that are not ticks', () => {
    const { client, batches, last } = setup();
    client.connect();
    last().handlers.onOpen();
    last().handlers.onMessage('{"type":"error","code":"BAD_JSON","message":"x"}');
    last().handlers.onMessage('not json');
    last().handlers.onMessage('{"type":"tick","symbol":"AAPL","priceCents":"1","t":1}');
    jest.advanceTimersByTime(100);
    expect(batches).toHaveLength(0);
  });

  describe('connection status', () => {
    it('goes syncing -> live -> offline -> live', () => {
      const { client, statuses, last } = setup();
      client.connect();
      last().handlers.onOpen();
      last().handlers.onClose();
      jest.advanceTimersByTime(1000);
      last().handlers.onOpen();
      expect(statuses).toEqual(['live', 'offline', 'live']);
    });

    it('goes live -> syncing in the background, then live again on resume', () => {
      const { client, statuses, last } = setup();
      client.connect();
      last().handlers.onOpen();
      client.disconnect();
      client.connect();
      last().handlers.onOpen();
      expect(statuses).toEqual(['live', 'syncing', 'live']);
    });

    it('goes to offline when the server is down on resume, and keeps retrying', () => {
      const { client, statuses, transports, last } = setup();
      client.connect();
      last().handlers.onOpen();
      client.disconnect();
      client.connect();
      last().handlers.onClose();
      expect(statuses).toEqual(['live', 'syncing', 'offline']);
      jest.advanceTimersByTime(1000);
      expect(transports).toHaveLength(3);
    });

    it('goes offline right away when the server is down at launch, and keeps retrying', () => {
      const { client, statuses, transports, last } = setup();
      client.connect();
      last().handlers.onClose();
      expect(statuses).toEqual(['offline']);
      jest.advanceTimersByTime(1000);
      expect(transports).toHaveLength(2);
      last().handlers.onOpen();
      expect(statuses).toEqual(['offline', 'live']);
    });

    it('goes offline when the address is unknown (no transport at all)', () => {
      const client = createSocketClient({
        createTransport: () => {
          throw new Error('no host');
        },
        getUrl: () => 'ws://x',
        random: () => 0,
      });
      const statuses: ConnectionStatus[] = [];
      client.onStatus((status) => statuses.push(status));
      client.connect();
      expect(statuses).toEqual(['offline']);
      client.disconnect();
    });

    it('waits longer after each failed attempt and starts again after an open', () => {
      const { client, transports, last } = setup(() => 1);
      client.connect();
      last().handlers.onClose();
      jest.advanceTimersByTime(999);
      expect(transports).toHaveLength(1);
      jest.advanceTimersByTime(1);
      last().handlers.onClose();
      jest.advanceTimersByTime(1999);
      expect(transports).toHaveLength(2);
      jest.advanceTimersByTime(1);
      expect(transports).toHaveLength(3);
      last().handlers.onOpen();
      last().handlers.onClose();
      jest.advanceTimersByTime(1000);
      expect(transports).toHaveLength(4);
    });

    it('schedules one reconnect when the socket reports an error and then a close', () => {
      const { client, transports, last } = setup();
      client.connect();
      last().handlers.onOpen();
      const { handlers } = last();
      handlers.onClose();
      handlers.onClose();
      jest.advanceTimersByTime(60000);
      expect(transports).toHaveLength(2);
    });
  });

  it('sends 120 symbols in 3 messages', () => {
    const { client, last } = setup();
    for (let i = 0; i < 120; i += 1) client.subscribe(`S${i}`);
    client.connect();
    last().handlers.onOpen();
    expect(messages(last()).map((message) => message.symbols.length)).toEqual([50, 50, 20]);
  });

  it('does not send a symbol released while offline when it opens again', () => {
    const { client, last } = setup();
    client.connect();
    last().handlers.onOpen();
    const release = client.subscribe('AAPL');
    last().handlers.onClose();
    release();
    jest.advanceTimersByTime(1000);
    last().handlers.onOpen();
    expect(messages(last())).toEqual([]);
  });

  it('drops a tick that was waiting when the socket dropped', () => {
    const { client, batches, last, tick } = setup();
    client.connect();
    last().handlers.onOpen();
    tick('AAPL', 100);
    last().handlers.onClose();
    jest.advanceTimersByTime(100);
    expect(batches).toHaveLength(0);
  });

  describe('disconnect', () => {
    it('cancels a reconnect that is waiting, and a second connect() does not open twice', () => {
      const { client, transports, last } = setup();
      client.connect();
      client.connect();
      expect(transports).toHaveLength(1);
      last().handlers.onClose();
      client.disconnect();
      jest.advanceTimersByTime(60000);
      expect(transports).toHaveLength(1);
    });

    it('ignores open and messages of the socket it closed, even after a new connect', () => {
      const { client, statuses, batches, last } = setup();
      client.connect();
      const old = last().handlers;
      client.disconnect();
      client.connect();
      old.onOpen();
      old.onMessage('{"type":"tick","symbol":"AAPL","priceCents":1,"t":1}');
      jest.advanceTimersByTime(100);
      expect(statuses).toEqual([]);
      expect(batches).toHaveLength(0);
    });

    it('starts the backoff over after a disconnect', () => {
      const { client, transports, last } = setup(() => 1);
      client.connect();
      last().handlers.onClose();
      jest.advanceTimersByTime(1000);
      last().handlers.onClose();
      client.disconnect();
      client.connect();
      last().handlers.onClose();
      jest.advanceTimersByTime(1000);
      expect(transports).toHaveLength(4);
    });

    it('closes the socket, stops the reconnects and the flush, and goes back to syncing', () => {
      const { client, statuses, batches, transports, last, tick } = setup();
      client.connect();
      const { handlers } = last();
      handlers.onOpen();
      tick('AAPL', 100);
      client.disconnect();
      jest.advanceTimersByTime(60000);
      expect(last().closed).toBe(true);
      expect(batches).toHaveLength(0);
      expect(statuses).toEqual(['live', 'syncing']);
      expect(transports).toHaveLength(1);
      handlers.onClose();
      jest.advanceTimersByTime(60000);
      expect(transports).toHaveLength(1);
    });

    it('opens a new socket on connect and sends the active symbols again', () => {
      const { client, transports, last } = setup();
      client.connect();
      last().handlers.onOpen();
      client.subscribe('AAPL');
      client.disconnect();
      client.connect();
      last().handlers.onOpen();
      expect(transports).toHaveLength(2);
      expect(messages(last())).toEqual([{ type: 'subscribe', symbols: ['AAPL'] }]);
    });
  });
});
