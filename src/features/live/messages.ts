// What goes over the wire (see "Mock backend contract" in docs/plan.md) and the small parts the
// socket client is built from: tick parser, tick batches, symbol counts, listeners, subscribe messages.
import type { Transport } from './transport';

// Far under the 1 KB limit the server puts on a message.
const SYMBOLS_PER_MESSAGE = 50;

export type Tick = { symbol: string; priceCents: number; t: number };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** A `tick` message as a `Tick`, or null for anything else (errors, bad JSON, wrong shapes). */
export function parseTick(text: string): Tick | null {
  let message: unknown;
  try {
    message = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(message) || message.type !== 'tick') return null;
  const { symbol, priceCents, t } = message;
  if (typeof symbol !== 'string' || typeof priceCents !== 'number' || typeof t !== 'number') return null;
  return { symbol, priceCents, t };
}

/** Holds ticks for `delayMs`, then hands them over as one batch (the last tick of each symbol). */
export function createBatcher(onBatch: (batch: Tick[]) => void, delayMs: number) {
  const pending = new Map<string, Tick>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  return {
    add(tick: Tick) {
      pending.set(tick.symbol, tick);
      timer ??= setTimeout(() => {
        timer = undefined;
        const batch = [...pending.values()];
        pending.clear();
        onBatch(batch);
      }, delayMs);
    },
    /** Drops what is waiting and stops the timer. */
    cancel() {
      clearTimeout(timer);
      timer = undefined;
      pending.clear();
    },
  };
}

/** How many users each symbol has. `add` and `remove` say when the server must hear about it. */
export function createCounts() {
  const counts = new Map<string, number>();
  return {
    symbols: () => [...counts.keys()],
    add(symbol: string): boolean {
      const count = counts.get(symbol) ?? 0;
      counts.set(symbol, count + 1);
      return count === 0;
    },
    remove(symbol: string): boolean {
      const left = (counts.get(symbol) ?? 1) - 1;
      if (left > 0) counts.set(symbol, left);
      else counts.delete(symbol);
      return left <= 0;
    },
  };
}

/** A set of listeners: `on` adds one and returns how to remove it. */
export function createEmitter<Value>() {
  const listeners = new Set<(value: Value) => void>();
  return {
    on(listener: (value: Value) => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    emit: (value: Value) => listeners.forEach((listener) => listener(value)),
  };
}

export function sendSymbols(transport: Transport | null, type: 'subscribe' | 'unsubscribe', symbols: string[]) {
  for (let i = 0; i < symbols.length; i += SYMBOLS_PER_MESSAGE) {
    transport?.send(JSON.stringify({ type, symbols: symbols.slice(i, i + SYMBOLS_PER_MESSAGE) }));
  }
}
