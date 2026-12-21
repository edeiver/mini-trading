import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { PriceHeader } from './PriceHeader';

const show = (priceCents: number, status: 'live' | 'syncing' | 'offline' = 'live') =>
  render(<PriceHeader exchange="NASDAQ" priceCents={priceCents} prevCloseCents={19077} status={status} />);

describe('PriceHeader', () => {
  it('shows the exchange, the big price and the day change for a gain', async () => {
    await show(19428);
    expect(screen.getByText('NASDAQ · US Equity')).toBeOnTheScreen();
    expect(screen.getByText('$194.28')).toBeOnTheScreen();
    expect(screen.getByText('+$3.51 (+1.84%)')).toBeOnTheScreen();
    expect(screen.getByText('Today')).toBeOnTheScreen();
  });

  it('shows a loss with its sign', async () => {
    await show(18977);
    expect(screen.getByText('-$1.00 (-0.52%)')).toBeOnTheScreen();
  });

  it('shows no sign when the price equals the previous close', async () => {
    await show(19077);
    expect(screen.getByText('$0.00 (0.00%)')).toBeOnTheScreen();
  });

  it.each([
    ['live', 'Live'],
    ['syncing', 'Syncing'],
    ['offline', 'Offline'],
  ] as const)('shows the %s badge', async (status, label) => {
    await show(19428, status);
    expect(screen.getByText(label)).toBeOnTheScreen();
  });
});
