import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import Constants from 'expo-constants';

import { ApiError, ConfigError, NetworkError } from '../../services/http';
import { fetchStockDetail, fetchStockHistory, fetchStocks } from './api';
import type { StockDetail } from './types';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { hostUri: '192.168.1.20:8081' } },
}));

const detail: StockDetail = {
  symbol: 'AAPL',
  name: 'Apple Inc.',
  exchange: 'NASDAQ',
  priceCents: 18_950,
  prevCloseCents: 18_700,
  openCents: 18_720,
  highCents: 19_000,
  lowCents: 18_650,
  marketCapCents: 295_000_000_000_000,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

let fetchMock: jest.SpiedFunction<typeof fetch>;

beforeEach(() => {
  Constants.expoConfig = { name: 'mini-trading', slug: 'mini-trading', hostUri: '192.168.1.20:8081' };
  fetchMock = jest.spyOn(globalThis, 'fetch');
});

afterEach(() => {
  fetchMock.mockRestore();
});

describe('success', () => {
  it('fetchStocks unwraps the list and calls the LAN host on port 3000', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ stocks: [detail] }));
    await expect(fetchStocks()).resolves.toEqual([detail]);
    expect(fetchMock).toHaveBeenCalledWith('http://192.168.1.20:3000/stocks', expect.anything());
  });

  it('fetchStockDetail returns the stock', async () => {
    fetchMock.mockResolvedValue(jsonResponse(detail));
    await expect(fetchStockDetail('AAPL')).resolves.toEqual(detail);
    expect(fetchMock.mock.calls[0][0]).toBe('http://192.168.1.20:3000/stocks/AAPL');
  });

  it('fetchStockHistory sends the period', async () => {
    const history = { symbol: 'AAPL', period: '1W', points: [{ t: 1, priceCents: 100 }] };
    fetchMock.mockResolvedValue(jsonResponse(history));
    await expect(fetchStockHistory('AAPL', '1W')).resolves.toEqual(history);
    expect(fetchMock.mock.calls[0][0]).toBe('http://192.168.1.20:3000/stocks/AAPL/history?period=1W');
  });
});

describe('base URL', () => {
  it.each<[string, string]>([
    ['a real-looking LAN hostUri with the Metro port', '192.168.1.34:8081'],
    ['a hostUri without a port', '192.168.1.34'],
  ])('%s resolves to port 3000 on the same host', async (_label, hostUri) => {
    Constants.expoConfig = { name: 'mini-trading', slug: 'mini-trading', hostUri };
    fetchMock.mockResolvedValue(jsonResponse({ stocks: [] }));
    await fetchStocks();
    expect(fetchMock.mock.calls[0][0]).toBe('http://192.168.1.34:3000/stocks');
  });
});

describe('abort signal', () => {
  it('forwards the signal to fetch', async () => {
    const controller = new AbortController();
    fetchMock.mockResolvedValue(jsonResponse({ stocks: [] }));
    await fetchStocks(controller.signal);
    expect(fetchMock.mock.calls[0][1]).toEqual({ signal: controller.signal });
  });

  it('an abort stays an abort even if the error has an unexpected shape', async () => {
    const controller = new AbortController();
    controller.abort();
    fetchMock.mockRejectedValue('aborted');
    await expect(fetchStocks(controller.signal)).rejects.toBe('aborted');
  });
});

describe('server errors', () => {
  it('a 200 whose body is not JSON becomes INVALID_JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<html>Login</html>', { status: 200 }));
    await expect(fetchStocks()).rejects.toMatchObject({ name: 'ApiError', code: 'INVALID_JSON' });
  });

  it('404 STOCK_NOT_FOUND becomes an ApiError', async () => {
    const body = { error: { code: 'STOCK_NOT_FOUND', message: 'No stock with symbol "ZZZ".' } };
    fetchMock.mockResolvedValue(jsonResponse(body, 404));
    const error = await fetchStockDetail('ZZZ').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, code: 'STOCK_NOT_FOUND', message: body.error.message });
    expect(error).not.toBeInstanceOf(NetworkError);
  });

  it('400 INVALID_PERIOD becomes an ApiError', async () => {
    const body = { error: { code: 'INVALID_PERIOD', message: 'Bad period.' } };
    fetchMock.mockResolvedValue(jsonResponse(body, 400));
    await expect(fetchStockHistory('AAPL', '1D')).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      code: 'INVALID_PERIOD',
    });
  });

  it('an error body that is not JSON becomes UNKNOWN_RESPONSE', async () => {
    fetchMock.mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }));
    await expect(fetchStocks()).rejects.toMatchObject({ status: 502, code: 'UNKNOWN_RESPONSE' });
  });
});

describe('network and config errors', () => {
  it('a rejected fetch becomes a NetworkError, not an ApiError', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    const error = await fetchStocks().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(NetworkError);
    expect(error).not.toBeInstanceOf(ApiError);
  });

  it('an abort is rethrown untouched', async () => {
    const abort = new DOMException('Aborted', 'AbortError');
    fetchMock.mockRejectedValue(abort);
    await expect(fetchStocks()).rejects.toBe(abort);
  });

  it.each<[string, string | undefined]>([
    ['empty', ''],
    ['missing', undefined],
  ])('%s hostUri throws a ConfigError and never calls fetch', async (_label, hostUri) => {
    Constants.expoConfig = { name: 'mini-trading', slug: 'mini-trading', hostUri };
    const error = await fetchStocks().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ConfigError);
    expect(error).toHaveProperty('message', expect.stringContaining('hostUri is empty'));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('a null expoConfig throws a ConfigError', async () => {
    Constants.expoConfig = null;
    await expect(fetchStocks()).rejects.toBeInstanceOf(ConfigError);
  });
});
