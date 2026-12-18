// WS /ws: clients subscribe to symbols and get one tick per second for each. No clock here:
// the caller injects `now`. This file owns the only timers of the server (tick and ping).
import { WebSocket, WebSocketServer } from 'ws';

/** Larger frames make `ws` close that socket with 1009 (Message Too Big). */
export const MAX_PAYLOAD_BYTES = 1024;
const TYPES = new Set(['subscribe', 'unsubscribe']);

function parse(raw) {
  let message;
  try {
    message = JSON.parse(raw.toString());
  } catch {
    return { error: { code: 'BAD_JSON', message: 'Message is not valid JSON.' } };
  }
  const valid =
    message !== null &&
    typeof message === 'object' &&
    TYPES.has(message.type) &&
    Array.isArray(message.symbols) &&
    message.symbols.every((symbol) => typeof symbol === 'string');
  if (!valid) {
    return {
      error: {
        code: 'BAD_MESSAGE',
        message: 'Expected { type: "subscribe" | "unsubscribe", symbols: string[] }.',
      },
    };
  }
  return { message };
}

/**
 * @param {{ server: import('node:http').Server, market: { tick: (t: number) => { symbol: string,
 *   priceCents: number, t: number }[], snapshot: (symbol: string) => unknown },
 *   now: () => number, intervalMs?: number, pingMs?: number }} input
 */
export function createWebSocketServer({ server, market, now, intervalMs = 1000, pingMs = 30000 }) {
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: MAX_PAYLOAD_BYTES });
  /** socket -> { alive, symbols } */
  const clients = new Map();

  function send(socket, payload) {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
  }

  function handle(socket, raw) {
    const { message, error } = parse(raw);
    if (error) return send(socket, { type: 'error', ...error });
    const { symbols } = clients.get(socket);
    const unknown = [];
    for (const symbol of message.symbols) {
      // Same normalization as REST (`findStock`): "aapl" and "AAPL" are one symbol.
      const key = symbol.toUpperCase();
      if (market.snapshot(key) === undefined) unknown.push(symbol);
      else if (message.type === 'subscribe') symbols.add(key);
      else symbols.delete(key);
    }
    if (unknown.length > 0) {
      send(socket, { type: 'error', code: 'UNKNOWN_SYMBOL', message: `Unknown symbols: ${unknown.join(', ')}.` });
    }
  }

  wss.on('connection', (socket) => {
    const state = { alive: true, symbols: new Set() };
    clients.set(socket, state);
    socket.on('pong', () => {
      state.alive = true;
    });
    socket.on('message', (raw) => handle(socket, raw));
    socket.on('close', () => clients.delete(socket));
    socket.on('error', () => socket.terminate());
  });

  const tickTimer = setInterval(() => {
    for (const { symbol, priceCents, t } of market.tick(now())) {
      const payload = JSON.stringify({ type: 'tick', symbol, priceCents, t });
      for (const [socket, { symbols }] of clients) {
        if (symbols.has(symbol) && socket.readyState === WebSocket.OPEN) socket.send(payload);
      }
    }
  }, intervalMs);

  const pingTimer = setInterval(() => {
    for (const [socket, state] of clients) {
      if (!state.alive) {
        socket.terminate();
        continue;
      }
      state.alive = false;
      socket.ping();
    }
  }, pingMs);

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    clearInterval(tickTimer);
    clearInterval(pingTimer);
    for (const socket of clients.keys()) socket.terminate();
    wss.close();
  }

  // `server.close()` only emits 'close' once every connection has ended, so a caller that wants to
  // shut down with clients still connected must call `close()` first (as the tests do).
  server.once('close', close);
  return { close };
}
