import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { ApiError } from '../../services/http';
import * as api from './api';
import type { StockDetail } from './types';
import { useStockDetail } from './useStockDetail';

const apple: StockDetail = {
  symbol: 'AAPL',
  name: 'Apple Inc.',
  exchange: 'NASDAQ',
  priceCents: 19428,
  prevCloseCents: 19077,
  openCents: 19077,
  highCents: 19510,
  lowCents: 18994,
  marketCapCents: 296_000_000_000_000,
};

describe('useStockDetail', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('starts loading, then returns the stock', async () => {
    let resolve!: (stock: StockDetail) => void;
    const pending = new Promise<StockDetail>((onResolve) => {
      resolve = onResolve;
    });
    const fetchDetail = jest.spyOn(api, 'fetchStockDetail').mockReturnValue(pending);
    const { result } = await renderHook(() => useStockDetail('AAPL'));
    expect(result.current).toMatchObject({ status: 'loading', stock: null });

    await act(async () => resolve(apple));
    expect(result.current.status).toBe('success');
    expect(result.current.stock).toEqual(apple);
    expect(fetchDetail).toHaveBeenCalledWith('AAPL', expect.any(AbortSignal));
  });

  it('reports a 404 STOCK_NOT_FOUND as notFound', async () => {
    jest
      .spyOn(api, 'fetchStockDetail')
      .mockRejectedValue(new ApiError(404, 'STOCK_NOT_FOUND', 'No stock.'));
    const { result } = await renderHook(() => useStockDetail('ZZZZ'));
    await waitFor(() => expect(result.current.status).toBe('notFound'));
    expect(result.current.stock).toBeNull();
  });

  it('reports an empty symbol as notFound without calling the server', async () => {
    const fetchDetail = jest.spyOn(api, 'fetchStockDetail');
    const { result } = await renderHook(() => useStockDetail(''));
    await waitFor(() => expect(result.current.status).toBe('notFound'));
    expect(fetchDetail).not.toHaveBeenCalled();
  });

  it('reports any other failure as error, and retry loads again', async () => {
    const fetchDetail = jest
      .spyOn(api, 'fetchStockDetail')
      .mockRejectedValueOnce(new ApiError(500, 'INTERNAL_ERROR', 'Boom.'))
      .mockResolvedValue(apple);
    const { result } = await renderHook(() => useStockDetail('AAPL'));
    await waitFor(() => expect(result.current.status).toBe('error'));

    await act(async () => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(fetchDetail).toHaveBeenCalledTimes(2);
  });
});
