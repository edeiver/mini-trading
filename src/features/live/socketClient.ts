// One socket for the whole app. Screens subscribe per symbol with a count: the socket asks the
// server for a symbol on its first user and drops it on its last. Ticks reach listeners in batches.
// `subscribe()` returns the function that gives that user's share back (safe to call twice).
// Status: `syncing` = connecting (first start, or back from the background); `live` = socket open;
// `offline` = an attempt failed or the socket dropped on its own. `disconnect()` is on purpose
// (app in the background): no reconnect, and the status goes back to `syncing`.
import { createBatcher, createCounts, createEmitter, parseTick, sendSymbols, type Tick } from './messages';
import { createWebSocketTransport, getSocketUrl, type CreateTransport, type Transport } from './transport';

export type ConnectionStatus = 'syncing' | 'live' | 'offline';

const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 30000;
const FLUSH_MS = 100;

/** Exponential from 1 s, capped at 30 s. Equal jitter: half is fixed, half is random. */
export function backoffDelay(attempt: number, random: () => number): number {
  const ceiling = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** attempt);
  return ceiling / 2 + (random() * ceiling) / 2;
}

type ClientOptions = { createTransport: CreateTransport; getUrl: () => string; random: () => number };

export function createSocketClient({ createTransport, getUrl, random }: ClientOptions) {
  const counts = createCounts();
  const batches = createEmitter<Tick[]>();
  const statuses = createEmitter<ConnectionStatus>();
  const batcher = createBatcher(batches.emit, FLUSH_MS);
  let status: ConnectionStatus = 'syncing';
  let transport: Transport | null = null;
  let isOpen = false;
  let wanted = false;
  let failures = 0;
  let attemptId = 0; // events of an older attempt are ignored
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

  function setStatus(next: ConnectionStatus) {
    if (next === status) return;
    status = next;
    statuses.emit(next);
  }

  function release() {
    attemptId += 1;
    isOpen = false;
    batcher.cancel();
    transport?.close();
    transport = null;
  }

  function fail() {
    release();
    setStatus('offline');
    if (!wanted) return;
    reconnectTimer = setTimeout(open, backoffDelay(failures, random));
    failures += 1;
  }

  function open() {
    const id = (attemptId += 1);
    try {
      transport = createTransport(getUrl(), {
        onOpen: () => {
          if (id !== attemptId) return;
          isOpen = true;
          failures = 0;
          setStatus('live');
          sendSymbols(transport, 'subscribe', counts.symbols());
        },
        onMessage: (text) => {
          const tick = id === attemptId ? parseTick(text) : null;
          if (tick) batcher.add(tick);
        },
        onClose: () => {
          if (id === attemptId) fail();
        },
      });
    } catch {
      fail();
    }
  }

  return {
    connect() {
      if (wanted) return;
      wanted = true;
      failures = 0;
      open();
    },
    disconnect() {
      wanted = false;
      clearTimeout(reconnectTimer);
      release();
      setStatus('syncing');
    },
    subscribe(symbol: string): () => void {
      if (counts.add(symbol) && isOpen) sendSymbols(transport, 'subscribe', [symbol]);
      let released = false;
      return () => {
        if (released) return;
        released = true;
        if (counts.remove(symbol) && isOpen) sendSymbols(transport, 'unsubscribe', [symbol]);
      };
    },
    onBatch: batches.on,
    onStatus: statuses.on,
  };
}

export type SocketClient = ReturnType<typeof createSocketClient>;

/** The client of the app. Creating it opens nothing: `connect()` does. */
export const socketClient = createSocketClient({
  createTransport: createWebSocketTransport,
  getUrl: getSocketUrl,
  random: Math.random,
});
