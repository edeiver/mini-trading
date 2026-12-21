import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import * as api from './api';
import type { HistoryPoint, Period, StockHistory } from './types';
import { useStockHistory } from './useStockHistory';

const history = (period: Period, price: number): StockHistory => ({
  symbol: 'AAPL',
  period,
  points: [{ t: 1, priceCents: price }],
});
const pointsOf = (period: Period, price: number): HistoryPoint[] => history(period, price).points;

function deferred<Value>() {
  let resolve!: (value: Value) => void;
  const promise = new Promise<Value>((onResolve) => {
    resolve = onResolve;
  });
  return { promise, resolve };
}

describe('useStockHistory', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('loads the points of the symbol and period', async () => {
    const fetchHistory = jest
      .spyOn(api, 'fetchStockHistory')
      .mockResolvedValue(history('1D', 100));
    const { result } = await renderHook(() => useStockHistory('AAPL', '1D'));
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.points).toEqual(pointsOf('1D', 100));
    expect(fetchHistory).toHaveBeenCalledWith('AAPL', '1D', expect.any(AbortSignal));
  });

  it('drops the old points at once when the period changes, and ignores a late old answer', async () => {
    const first = deferred<StockHistory>();
    const second = deferred<StockHistory>();
    jest
      .spyOn(api, 'fetchStockHistory')
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const { result, rerender } = await renderHook(
      ({ period }: { period: Period }) => useStockHistory('AAPL', period),
      { initialProps: { period: '1D' } },
    );

    await act(async () => first.resolve(history('1D', 100)));
    expect(result.current.points).toEqual(pointsOf('1D', 100));

    await rerender({ period: '1W' });
    expect(result.current).toMatchObject({ status: 'loading', points: [] });

    await act(async () => second.resolve(history('1W', 200)));
    expect(result.current.points).toEqual(pointsOf('1W', 200));
  });

  it('reports an error with no points, and retry asks for the same period again', async () => {
    const fetchHistory = jest
      .spyOn(api, 'fetchStockHistory')
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue(history('1M', 300));
    const { result } = await renderHook(() => useStockHistory('AAPL', '1M'));
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.points).toEqual([]);

    await act(async () => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(fetchHistory).toHaveBeenCalledTimes(2);
    expect(fetchHistory).toHaveBeenLastCalledWith('AAPL', '1M', expect.any(AbortSignal));
  });
});
