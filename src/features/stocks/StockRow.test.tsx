import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, render } from '@testing-library/react-native';

import { useWatchlistStore } from '../watchlist/watchlistStore';
import { StockRow } from './StockRow';
import type { StockSummary } from './types';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockRendered = jest.fn<(symbol: string, isStarred: boolean) => void>();

jest.mock('./StockRowView', () => ({
  StockRowView: ({ stock, isStarred }: { stock: StockSummary; isStarred: boolean }) => {
    mockRendered(stock.symbol, isStarred);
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
    expect(mockRendered).toHaveBeenLastCalledWith('AAPL', true);
    expect(rendersOf('MSFT')).toBe(1);
  });
});
