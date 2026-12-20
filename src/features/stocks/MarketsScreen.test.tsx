// Tests the Markets route screen. It lives here and not in src/app, because every file in src/app is a route.
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useCallback, useState } from 'react';

import Markets from '../../app/(tabs)/index';
import { useWatchlistStore } from '../watchlist/watchlistStore';
import type { StockSummary } from './types';

const mockUseStocks = jest.fn<() => { status: string; stocks: StockSummary[]; retry: () => void }>();

jest.mock('./useStocks', () => ({ useStocks: () => mockUseStocks() }));
jest.mock('../../components/FloatingTabBar', () => ({ useTabBarSpace: () => 0 }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const apple: StockSummary = {
  symbol: 'AAPL',
  name: 'Apple Inc.',
  exchange: 'NASDAQ',
  priceCents: 19428,
  prevCloseCents: 19075,
};

const retry = jest.fn();
const show = (status: string, stocks: StockSummary[] = []) =>
  mockUseStocks.mockReturnValue({ status, stocks, retry });

describe('Markets screen states', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useWatchlistStore.setState({ starred: {}, hydrated: true });
  });

  it('shows the skeleton until the saved stars are read', async () => {
    useWatchlistStore.setState({ hydrated: false });
    show('success', [apple]);
    await render(<Markets />);
    expect(screen.getByLabelText('Loading stocks')).toBeOnTheScreen();
    expect(screen.queryByText('AAPL')).not.toBeOnTheScreen();

    await act(async () => useWatchlistStore.setState({ hydrated: true }));
    expect(screen.getByText('AAPL')).toBeOnTheScreen();
  });

  it('flips the star when it is pressed', async () => {
    show('success', [apple]);
    await render(<Markets />);
    await fireEvent.press(screen.getByLabelText('Add AAPL to watchlist'));
    expect(screen.getByLabelText('Remove AAPL from watchlist')).toBeOnTheScreen();
  });

  it('shows the skeleton while loading', async () => {
    show('loading');
    await render(<Markets />);
    expect(screen.getByLabelText('Loading stocks')).toBeOnTheScreen();
    expect(screen.getByText('Loading prices')).toBeOnTheScreen();
    expect(screen.queryByTestId('state-message')).not.toBeOnTheScreen();
  });

  it('shows the error with Retry, and announces it politely', async () => {
    show('error');
    await render(<Markets />);
    expect(screen.getByText('Unable to load live prices')).toBeOnTheScreen();
    expect(screen.getByTestId('state-message')).toHaveProp('aria-live', 'polite');
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('shows the empty state without a button and without announcing', async () => {
    show('success', []);
    await render(<Markets />);
    expect(screen.getByText('No stocks available')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
    expect(screen.getByTestId('state-message')).not.toHaveProp('aria-live', 'polite');
  });

  it('goes from the error, through loading, to the list when Retry is pressed', async () => {
    let finishLoading = () => {};
    // A small real hook: Retry moves to loading, and the test decides when the request ends.
    mockUseStocks.mockImplementation(() => {
      const [status, setStatus] = useState('error');
      const retryRequest = useCallback(() => {
        setStatus('loading');
        new Promise<void>((resolve) => {
          finishLoading = resolve;
        }).then(() => setStatus('success'));
      }, []);
      return { status, stocks: status === 'success' ? [apple] : [], retry: retryRequest };
    });
    await render(<Markets />);
    expect(screen.getByText('Unable to load live prices')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByLabelText('Loading stocks')).toBeOnTheScreen();
    expect(screen.queryByText('Unable to load live prices')).not.toBeOnTheScreen();

    await act(async () => finishLoading());
    expect(screen.getByText('AAPL')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Loading stocks')).not.toBeOnTheScreen();
  });

  it('shows the rows when there are stocks', async () => {
    show('success', [apple]);
    await render(<Markets />);
    expect(screen.getByText('AAPL')).toBeOnTheScreen();
    expect(screen.queryByTestId('state-message')).not.toBeOnTheScreen();
  });
});
