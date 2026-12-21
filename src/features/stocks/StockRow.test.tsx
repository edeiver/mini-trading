import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { usePriceStore } from '../live/priceStore';
import { socketClient } from '../live/socketClient';
import { useWatchlistStore } from '../watchlist/watchlistStore';
import { StockRow } from './StockRow';
import type { StockSummary } from './types';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

const mockRendered = jest.fn<(symbol: string, isStarred: boolean, priceCents: number) => void>();

jest.mock('./StockRowView', () => ({
  StockRowView: ({ stock, isStarred }: { stock: StockSummary; isStarred: boolean }) => {
    mockRendered(stock.symbol, isStarred, stock.priceCents);
    return null;
  },
}));

const stock = (symbol: string): StockSummary => ({
  symbol,
  name: symbol,
  exchange: 'NASDAQ',
  priceCents: 10000,
  prevCloseCents: 10000,
});
const rendersOf = (symbol: string) =>
  mockRendered.mock.calls.filter(([rendered]) => rendered === symbol).length;

describe('StockRow', () => {
  beforeEach(() => {
    mockRendered.mockClear();
    useWatchlistStore.setState({ starred: {}, hydrated: true });
    usePriceStore.setState({ prices: {}, status: 'syncing' });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('opens the detail of its symbol when pressed', async () => {
    await render(<StockRow stock={stock('AAPL')} isFirst isLast onToggleStar={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'AAPL, AAPL, $100.00' }));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/stock/[symbol]', params: { symbol: 'AAPL' } });
  });

  it('lets a screen reader toggle the star with a custom action', async () => {
    const onToggleStar = jest.fn();
    await render(<StockRow stock={stock('AAPL')} isFirst isLast onToggleStar={onToggleStar} />);
    await fireEvent(screen.getByRole('button'), 'accessibilityAction', {
      nativeEvent: { actionName: 'toggleStar' },
    });
    expect(onToggleStar).toHaveBeenCalledWith('AAPL');
  });

  it('shows the REST price until the first tick, then the live price', async () => {
    await render(<StockRow stock={stock('AAPL')} isFirst isLast onToggleStar={jest.fn()} />);
    expect(mockRendered).toHaveBeenLastCalledWith('AAPL', false, 10000);

    await act(async () =>
      usePriceStore.getState().applyBatch([{ symbol: 'AAPL', priceCents: 10184, t: 1 }]),
    );
    expect(mockRendered).toHaveBeenLastCalledWith('AAPL', false, 10184);
  });

  it('does not re-render when a tick arrives for another symbol', async () => {
    const onToggleStar = jest.fn();
    await render(
      <>
        <StockRow stock={stock('AAPL')} isFirst isLast={false} onToggleStar={onToggleStar} />
        <StockRow stock={stock('MSFT')} isFirst={false} isLast onToggleStar={onToggleStar} />
      </>,
    );
    await act(async () =>
      usePriceStore.getState().applyBatch([{ symbol: 'AAPL', priceCents: 10184, t: 1 }]),
    );
    expect(rendersOf('AAPL')).toBe(2);
    expect(rendersOf('MSFT')).toBe(1);
  });

  it('subscribes its symbol on mount and gives the subscription back on unmount', async () => {
    const release = jest.fn();
    const subscribe = jest.spyOn(socketClient, 'subscribe').mockReturnValue(release);
    const { unmount } = await render(
      <StockRow stock={stock('AAPL')} isFirst isLast onToggleStar={jest.fn()} />,
    );
    expect(subscribe).toHaveBeenCalledTimes(1);
    expect(subscribe).toHaveBeenCalledWith('AAPL');
    expect(release).not.toHaveBeenCalled();

    await unmount();
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('subscribes once per row, even for the same symbol (the client counts them)', async () => {
    const subscribe = jest.spyOn(socketClient, 'subscribe').mockReturnValue(jest.fn());
    const onToggleStar = jest.fn();
    await render(
      <>
        <StockRow stock={stock('AAPL')} isFirst isLast={false} onToggleStar={onToggleStar} />
        <StockRow stock={stock('AAPL')} isFirst={false} isLast onToggleStar={onToggleStar} />
      </>,
    );
    expect(subscribe).toHaveBeenCalledTimes(2);
  });

  it('re-renders only when its own symbol changes', async () => {
    const onToggleStar = jest.fn();
    await render(
      <>
        <StockRow stock={stock('AAPL')} isFirst isLast={false} onToggleStar={onToggleStar} />
        <StockRow stock={stock('MSFT')} isFirst={false} isLast onToggleStar={onToggleStar} />
      </>,
    );
    expect(rendersOf('AAPL')).toBe(1);
    expect(rendersOf('MSFT')).toBe(1);

    await act(async () => useWatchlistStore.getState().toggle('AAPL'));
    expect(rendersOf('AAPL')).toBe(2);
    expect(mockRendered).toHaveBeenLastCalledWith('AAPL', true, 10000);
    expect(rendersOf('MSFT')).toBe(1);
  });
});
