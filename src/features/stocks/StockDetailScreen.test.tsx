// Tests the detail route screen. It lives here and not in src/app, because every file in src/app is a route.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render as renderUi, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import StockDetail from '../../app/stock/[symbol]';
import { usePriceStore } from '../live/priceStore';
import { socketClient } from '../live/socketClient';
import { useWatchlistStore } from '../watchlist/watchlistStore';
import type { StockDetail as StockDetailData } from './types';
import type { UseStockDetailResult } from './useStockDetail';
import type { UseStockHistoryResult } from './useStockHistory';

const mockUseStockDetail = jest.fn<(symbol: string) => UseStockDetailResult>();
const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockCanGoBack = true;
let mockParam: string | string[] | undefined = 'aapl';

jest.mock('./useStockDetail', () => ({ useStockDetail: (symbol: string) => mockUseStockDetail(symbol) }));
const mockHistory = jest.fn<() => UseStockHistoryResult>();
jest.mock('./useStockHistory', () => ({ useStockHistory: () => mockHistory() }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, replace: mockReplace }),
  useCanGoBack: () => mockCanGoBack,
  useLocalSearchParams: () => ({ symbol: mockParam }),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const apple: StockDetailData = {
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

const retry = jest.fn();
const show = (status: UseStockDetailResult['status'], stock: StockDetailData | null = null) =>
  mockUseStockDetail.mockReturnValue({ status, stock, retry });

describe('Stock detail screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCanGoBack = true;
    mockParam = 'aapl';
    useWatchlistStore.setState({ starred: {}, hydrated: true });
    usePriceStore.setState({ prices: {}, status: 'syncing' });
    mockHistory.mockReturnValue({ status: 'loading', points: [], retry: jest.fn() });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows the chart once the history has loaded', async () => {
    mockHistory.mockReturnValue({
      status: 'success',
      points: [
        { t: 0, priceCents: 100 },
        { t: 10, priceCents: 200 },
      ],
      retry: jest.fn(),
    });
    show('success', apple);
    await render(<StockDetail />);
    expect(screen.getByLabelText('Price chart')).toBeOnTheScreen();
  });

  it('shows no chart while the history loads', async () => {
    show('success', apple);
    await render(<StockDetail />);
    expect(screen.queryByLabelText('Price chart')).toBeNull();
  });

  it('shows the REST price, then the live price after a tick, and keeps it offline', async () => {
    const release = jest.fn();
    const subscribe = jest.spyOn(socketClient, 'subscribe').mockReturnValue(release);
    show('success', apple);
    const { unmount } = await render(<StockDetail />);
    expect(subscribe).toHaveBeenCalledWith('AAPL');
    expect(screen.getByText('$194.28')).toBeOnTheScreen();
    expect(screen.getByText('+$3.51 (+1.84%)')).toBeOnTheScreen();
    expect(screen.getByText('Syncing')).toBeOnTheScreen();

    await act(async () => {
      usePriceStore.getState().applyBatch([{ symbol: 'AAPL', priceCents: 19000, t: 1 }]);
      usePriceStore.setState({ status: 'live' });
    });
    expect(screen.getByText('$190.00')).toBeOnTheScreen();
    expect(screen.getByText('-$0.77 (-0.40%)')).toBeOnTheScreen();
    expect(screen.getByText('Live')).toBeOnTheScreen();

    await act(async () => usePriceStore.setState({ status: 'offline' }));
    expect(screen.getByText('$190.00')).toBeOnTheScreen();
    expect(screen.getByText('Offline')).toBeOnTheScreen();

    await unmount();
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('asks for the symbol in upper case and shows it in the header', async () => {
    show('success', apple);
    await render(<StockDetail />);
    expect(mockUseStockDetail).toHaveBeenCalledWith('AAPL');
    expect(screen.getByText('AAPL')).toBeTruthy();
    expect(screen.getByText('Apple Inc.')).toBeTruthy();
  });

  it('uses the first value when the URL repeats the symbol', async () => {
    mockParam = ['msft', 'aapl'];
    show('loading');
    await render(<StockDetail />);
    expect(mockUseStockDetail).toHaveBeenCalledWith('MSFT');
  });

  it('shows a loading indicator while loading', async () => {
    show('loading');
    await render(<StockDetail />);
    expect(screen.getByLabelText('Loading')).toBeTruthy();
    expect(screen.queryByTestId('state-message')).toBeNull();
  });

  it('shows the error with a Retry that retries', async () => {
    show('error');
    await render(<StockDetail />);
    expect(screen.getByText('Unable to load this stock')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('shows not found, without Retry and without a star', async () => {
    mockParam = 'zzzz';
    show('notFound');
    await render(<StockDetail />);
    expect(screen.getByText('Stock not found')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(screen.queryByLabelText(/watchlist/)).toBeNull();
  });

  it('toggles the star in the watchlist store', async () => {
    show('success', apple);
    await render(<StockDetail />);
    await fireEvent.press(screen.getByLabelText('Add AAPL to watchlist'));
    expect(useWatchlistStore.getState().starred).toEqual({ AAPL: true });
    expect(screen.getByLabelText('Remove AAPL from watchlist')).toBeTruthy();
  });

  it('goes back when there is a screen to go back to', async () => {
    show('success', apple);
    await render(<StockDetail />);
    await fireEvent.press(screen.getByLabelText('Back to Markets'));
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('goes to Markets when opened from a link (nothing to go back to)', async () => {
    mockCanGoBack = false;
    show('success', apple);
    await render(<StockDetail />);
    await fireEvent.press(screen.getByLabelText('Back to Markets'));
    expect(mockReplace).toHaveBeenCalledWith('/');
    expect(mockBack).not.toHaveBeenCalled();
  });
});
