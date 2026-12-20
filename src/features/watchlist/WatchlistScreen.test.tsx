// Tests the Watchlist route screen. It lives here and not in src/app, because every file in src/app is a route.
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import Watchlist from '../../app/(tabs)/watchlist';
import type { StockSummary } from '../stocks/types';
import { useWatchlistStore } from './watchlistStore';

const mockUseStocks = jest.fn<() => { status: string; stocks: StockSummary[]; retry: () => void }>();

jest.mock('../stocks/useStocks', () => ({ useStocks: () => mockUseStocks() }));
jest.mock('../../components/FloatingTabBar', () => ({ useTabBarSpace: () => 0 }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const stock = (symbol: string, name: string): StockSummary => ({
  symbol,
  name,
  exchange: 'NASDAQ',
  priceCents: 10000,
  prevCloseCents: 9900,
});
const stocks = [stock('AAPL', 'Apple Inc.'), stock('MSFT', 'Microsoft Corp.'), stock('AMZN', 'Amazon.com Inc.')];

const retry = jest.fn();
const show = (status: string, list: StockSummary[] = []) =>
  mockUseStocks.mockReturnValue({ status, stocks: list, retry });
const star = (...symbols: string[]) =>
  useWatchlistStore.setState({
    starred: Object.fromEntries(symbols.map((symbol) => [symbol, true as const])),
  });

describe('Watchlist screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useWatchlistStore.setState({ starred: {}, hydrated: true });
  });

  it('shows the skeleton while loading', async () => {
    show('loading');
    await render(<Watchlist />);
    expect(screen.getByLabelText('Loading stocks')).toBeOnTheScreen();
    expect(screen.getByText('Watchlist')).toBeOnTheScreen();
  });

  it('shows the skeleton until the saved stars are read', async () => {
    useWatchlistStore.setState({ hydrated: false });
    star('AAPL');
    show('success', stocks);
    await render(<Watchlist />);
    expect(screen.getByLabelText('Loading stocks')).toBeOnTheScreen();
    expect(screen.queryByText('AAPL')).not.toBeOnTheScreen();
  });

  it('shows the error with Retry', async () => {
    show('error');
    await render(<Watchlist />);
    expect(screen.getByText('Unable to load live prices')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('shows the empty state, without a button, when nothing is starred', async () => {
    show('success', stocks);
    await render(<Watchlist />);
    expect(screen.getByText('No favourites yet')).toBeOnTheScreen();
    expect(screen.getByText('Tap the star on any stock in Markets to follow it here.')).toBeOnTheScreen();
    expect(screen.getByText('0 starred')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });

  it('shows only the starred stocks', async () => {
    star('AAPL', 'AMZN');
    show('success', stocks);
    await render(<Watchlist />);
    expect(screen.getByText('AAPL')).toBeOnTheScreen();
    expect(screen.getByText('AMZN')).toBeOnTheScreen();
    expect(screen.queryByText('MSFT')).not.toBeOnTheScreen();
    expect(screen.getByText('2 starred')).toBeOnTheScreen();
  });

  it('removes a row when its star is pressed', async () => {
    star('AAPL', 'MSFT');
    show('success', stocks);
    await render(<Watchlist />);
    await fireEvent.press(screen.getByLabelText('Remove AAPL from watchlist'));
    expect(screen.queryByText('AAPL')).not.toBeOnTheScreen();
    expect(screen.getByText('MSFT')).toBeOnTheScreen();
    expect(screen.getByText('1 starred')).toBeOnTheScreen();
  });
});
