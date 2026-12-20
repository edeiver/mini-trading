import { beforeEach, describe, expect, it } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';

import { useConnectionStatus, usePrice, usePriceStore } from './priceStore';

const tick = (symbol: string, priceCents: number) => ({ symbol, priceCents, t: 1 });

describe('priceStore', () => {
  beforeEach(() => {
    usePriceStore.setState({ prices: {}, status: 'syncing' });
  });

  it('starts with no prices and the syncing status', () => {
    expect(usePriceStore.getState()).toMatchObject({ prices: {}, status: 'syncing' });
  });

  it('applies a whole batch in one update and keeps the symbols it does not carry', () => {
    usePriceStore.getState().applyBatch([tick('AAPL', 100), tick('MSFT', 200)]);
    let updates = 0;
    const unsubscribe = usePriceStore.subscribe(() => {
      updates += 1;
    });
    usePriceStore.getState().applyBatch([tick('AAPL', 101), tick('TSLA', 300)]);
    unsubscribe();
    expect(updates).toBe(1);
    expect(usePriceStore.getState().prices).toEqual({ AAPL: 101, MSFT: 200, TSLA: 300 });
  });

  it('does not notify for an empty batch', () => {
    let updates = 0;
    const unsubscribe = usePriceStore.subscribe(() => {
      updates += 1;
    });
    usePriceStore.getState().applyBatch([]);
    unsubscribe();
    expect(updates).toBe(0);
  });

  it('keeps the last prices when the connection goes offline, and after it comes back', () => {
    usePriceStore.getState().applyBatch([tick('AAPL', 100)]);
    usePriceStore.getState().setStatus('offline');
    expect(usePriceStore.getState()).toMatchObject({ prices: { AAPL: 100 }, status: 'offline' });
    usePriceStore.getState().setStatus('live');
    expect(usePriceStore.getState()).toMatchObject({ prices: { AAPL: 100 }, status: 'live' });
  });

  it('follows the status through syncing, live and offline', async () => {
    const { result } = await renderHook(() => useConnectionStatus());
    expect(result.current).toBe('syncing');
    await act(async () => usePriceStore.getState().setStatus('live'));
    expect(result.current).toBe('live');
    await act(async () => usePriceStore.getState().setStatus('offline'));
    expect(result.current).toBe('offline');
  });

  it('gives undefined before the first tick of a symbol, then its price', async () => {
    const { result } = await renderHook(() => usePrice('AAPL'));
    expect(result.current).toBeUndefined();
    await act(async () => usePriceStore.getState().applyBatch([tick('AAPL', 100)]));
    expect(result.current).toBe(100);
  });

  it('re-renders a symbol only when its own price changes', async () => {
    let renders = 0;
    await renderHook(() => {
      renders += 1;
      return usePrice('AAPL');
    });
    const afterMount = renders;
    await act(async () => usePriceStore.getState().applyBatch([tick('MSFT', 200)]));
    expect(renders).toBe(afterMount);
    await act(async () => usePriceStore.getState().applyBatch([tick('AAPL', 100)]));
    expect(renders).toBe(afterMount + 1);
  });
});
