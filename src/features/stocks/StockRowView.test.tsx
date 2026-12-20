import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { lightColors } from '../../theme';
import { StockRowView } from './StockRowView';
import type { StockSummary } from './types';

const stock = (priceCents: number, prevCloseCents: number): StockSummary => ({
  symbol: 'AAPL',
  name: 'Apple Inc.',
  exchange: 'NASDAQ',
  priceCents,
  prevCloseCents,
});

async function renderRow(summary: StockSummary, isStarred = false, onToggleStar = jest.fn()) {
  await render(
    <StockRowView stock={summary} isFirst isLast isStarred={isStarred} onToggleStar={onToggleStar} />,
  );
  return onToggleStar;
}

describe('StockRowView change', () => {
  it('shows a gain with + and the gain color', async () => {
    await renderRow(stock(19428, 19075));
    expect(screen.getByText('+1.85%')).toHaveStyle({ color: lightColors.gain });
  });

  it('shows a loss with - and the loss color', async () => {
    await renderRow(stock(13445, 13601));
    expect(screen.getByText('-1.15%')).toHaveStyle({ color: lightColors.loss });
  });

  it('shows no sign and a neutral color when unchanged', async () => {
    await renderRow(stock(10000, 10000));
    expect(screen.getByText('0.00%')).toHaveStyle({ color: lightColors.onSurfaceVariant });
  });

  it('shows the placeholder in the neutral color when the change is invalid', async () => {
    await renderRow(stock(10000, 0));
    expect(screen.getByText('--')).toHaveStyle({ color: lightColors.onSurfaceVariant });
  });
});

describe('StockRowView star', () => {
  it('offers to add when not starred', async () => {
    await renderRow(stock(100, 100), false);
    expect(screen.getByLabelText('Add AAPL to watchlist')).toBeOnTheScreen();
  });

  it('offers to remove when starred', async () => {
    await renderRow(stock(100, 100), true);
    expect(screen.getByLabelText('Remove AAPL from watchlist')).toBeOnTheScreen();
  });

  it('calls onToggleStar with the symbol', async () => {
    const onToggleStar = await renderRow(stock(100, 100));
    await fireEvent.press(screen.getByLabelText('Add AAPL to watchlist'));
    expect(onToggleStar).toHaveBeenCalledWith('AAPL');
  });
});
