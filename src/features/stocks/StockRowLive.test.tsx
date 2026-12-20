// The real row with the real view: the price on screen and its day change follow the live store.
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';

import { lightColors } from '../../theme';
import { usePriceStore } from '../live/priceStore';
import { StockRow } from './StockRow';
import type { StockSummary } from './types';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const apple: StockSummary = {
  symbol: 'AAPL',
  name: 'Apple Inc.',
  exchange: 'NASDAQ',
  priceCents: 10000,
  prevCloseCents: 10000,
};

describe('StockRow with live prices', () => {
  beforeEach(() => {
    usePriceStore.setState({ prices: {}, status: 'syncing' });
  });

  it('moves the price and the day change with the ticks, and keeps them when offline', async () => {
    await render(<StockRow stock={apple} isFirst isLast onToggleStar={jest.fn()} />);
    expect(screen.getByText('$100.00')).toBeOnTheScreen();

    await act(async () =>
      usePriceStore.getState().applyBatch([{ symbol: 'AAPL', priceCents: 10184, t: 1 }]),
    );
    expect(screen.getByText('$101.84')).toBeOnTheScreen();
    expect(screen.getByText('+1.84%')).toHaveStyle({ color: lightColors.gain });

    await act(async () =>
      usePriceStore.getState().applyBatch([{ symbol: 'AAPL', priceCents: 9900, t: 2 }]),
    );
    expect(screen.getByText('-1.00%')).toHaveStyle({ color: lightColors.loss });

    await act(async () => usePriceStore.getState().setStatus('offline'));
    expect(screen.getByText('$99.00')).toBeOnTheScreen();
  });
});
