// The live price of each symbol and the state of the connection. Prices are integer cents and are
// kept when the connection drops: the screens show the last known price next to an Offline badge.
import { create } from 'zustand';

import type { Tick } from './messages';
import type { ConnectionStatus } from './socketClient';

type PriceState = {
  prices: Record<string, number>;
  status: ConnectionStatus;
  applyBatch: (ticks: Tick[]) => void;
  setStatus: (status: ConnectionStatus) => void;
};

export const usePriceStore = create<PriceState>()((set) => ({
  prices: {},
  status: 'syncing',
  // One update for the whole batch, so a screen is told once and not once per tick.
  applyBatch: (ticks) =>
    set((state) => {
      if (ticks.length === 0) return state;
      const next = { ...state.prices };
      for (const { symbol, priceCents } of ticks) next[symbol] = priceCents;
      return { prices: next };
    }),
  setStatus: (status) => set({ status }),
}));

/** The live price of one symbol, or undefined before its first tick. Only its own ticks re-render. */
export const usePrice = (symbol: string): number | undefined =>
  usePriceStore((state) => state.prices[symbol]);

export const useConnectionStatus = (): ConnectionStatus => usePriceStore((state) => state.status);
