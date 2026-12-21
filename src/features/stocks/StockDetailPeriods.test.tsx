// Period switching on the detail screen, with the real useStockHistory and a hand-controlled server.
// It lives here and not in src/app, because every file in src/app is a route.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render as renderUi, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import StockDetail from '../../app/stock/[symbol]';
import { socketClient } from '../live/socketClient';
import * as api from './api';
import type { HistoryPoint, Period, StockDetail as StockDetailData, StockHistory } from './types';

jest.mock('./useStockDetail', () => ({
  useStockDetail: () => ({ status: 'success', stock: mockStock, retry: jest.fn() }),
}));
// The chart draws its first price as text, so the test can tell which period is on screen.
jest.mock('./PriceChart', () => ({
  PriceChart: ({ points }: { points: HistoryPoint[] }) => {
    const { Text: Label } = jest.requireActual<typeof import('react-native')>('react-native');
    return <Label>{`chart ${points[0].priceCents}`}</Label>;
  },
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), replace: jest.fn() }),
  useCanGoBack: () => true,
  useLocalSearchParams: () => ({ symbol: 'AAPL' }),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockStock: StockDetailData = {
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

const metrics = {
  frame: { x: 0, y: 0, width: 320, height: 640 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};
const render = (ui: ReactElement) =>
  renderUi(<SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>);

type Request = {
  period: Period;
  signal: AbortSignal;
  resolve: (price: number | null) => void;
  reject: () => void;
};

const history = (period: Period, price: number | null): StockHistory => ({
  symbol: 'AAPL',
  period,
  points: price === null ? [] : [{ t: 1, priceCents: price }],
});

describe('Stock detail: period switching', () => {
  let requests: Request[];

  beforeEach(() => {
    requests = [];
    jest.spyOn(socketClient, 'subscribe').mockReturnValue(jest.fn());
    jest.spyOn(api, 'fetchStockHistory').mockImplementation(
      (_symbol, period, signal) =>
        new Promise<StockHistory>((resolve, reject) => {
          requests.push({
            period,
            signal: signal ?? new AbortController().signal,
            resolve: (price) => resolve(history(period, price)),
            reject: () => reject(new Error('boom')),
          });
        }),
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const last = () => requests[requests.length - 1];
  const press = (period: Period) => fireEvent.press(screen.getByRole('tab', { name: period }));

  it('loads 1D first, and marks it selected', async () => {
    await render(<StockDetail />);
    expect(requests.map((request) => request.period)).toEqual(['1D']);
    expect(screen.getByRole('tab', { name: '1D', selected: true })).toBeOnTheScreen();
    expect(screen.getByLabelText('Loading chart')).toBeOnTheScreen();
  });

  it('shows loading, never the previous period, and aborts the old request', async () => {
    await render(<StockDetail />);
    await act(async () => requests[0].resolve(100));
    expect(screen.getByText('chart 100')).toBeOnTheScreen();

    await press('1W');
    expect(screen.queryByText('chart 100')).toBeNull();
    expect(screen.getByLabelText('Loading chart')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: '1W', selected: true })).toBeOnTheScreen();
    expect(requests[0].signal.aborted).toBe(true);

    await act(async () => last().resolve(200));
    expect(screen.getByText('chart 200')).toBeOnTheScreen();
  });

  it('ignores a late answer of the period that was left', async () => {
    await render(<StockDetail />);
    await press('1M');
    await act(async () => requests[0].resolve(111)); // the 1D answer arrives after the switch
    expect(screen.queryByText('chart 111')).toBeNull();
    expect(screen.getByLabelText('Loading chart')).toBeOnTheScreen();

    await act(async () => last().resolve(333));
    expect(screen.getByText('chart 333')).toBeOnTheScreen();
  });

  it('shows the error with Retry that asks again for the current period only', async () => {
    await render(<StockDetail />);
    await press('1Y');
    await act(async () => last().reject());
    expect(screen.getByText('Unable to load the chart.')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: '1Y', selected: true })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(requests.map((request) => request.period)).toEqual(['1D', '1Y', '1Y']);
    await act(async () => last().resolve(444));
    expect(screen.getByText('chart 444')).toBeOnTheScreen();
  });

  it('shows the empty state for a period without points', async () => {
    await render(<StockDetail />);
    await act(async () => requests[0].resolve(null));
    expect(screen.getByText('No data for this period.')).toBeOnTheScreen();
  });

  it('can switch while an error is showing', async () => {
    await render(<StockDetail />);
    await act(async () => requests[0].reject());
    await press('1W');
    expect(screen.queryByText('Unable to load the chart.')).toBeNull();
    expect(screen.getByLabelText('Loading chart')).toBeOnTheScreen();
  });
});
