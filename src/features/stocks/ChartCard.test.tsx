import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ChartCard } from './ChartCard';
import type { HistoryPoint } from './types';

const points: HistoryPoint[] = [
  { t: 0, priceCents: 100 },
  { t: 10, priceCents: 200 },
];

const show = (status: 'loading' | 'error' | 'success', list: HistoryPoint[] = [], onRetry = jest.fn()) =>
  render(
    <ChartCard period="1D" onPeriodChange={jest.fn()} status={status} points={list} onRetry={onRetry} />,
  );

describe('ChartCard', () => {
  it('shows a loading indicator and keeps the selector', async () => {
    await show('loading');
    expect(screen.getByLabelText('Loading chart')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Price chart')).toBeNull();
    expect(screen.getAllByRole('tab')).toHaveLength(4);
  });

  it('shows the error with a Retry that retries, and keeps the selector', async () => {
    const onRetry = jest.fn();
    await show('error', [], onRetry);
    expect(screen.getByText('Unable to load the chart.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('tab')).toHaveLength(4);
  });

  it('shows an empty message, without Retry, when the period has no points', async () => {
    await show('success', []);
    expect(screen.getByText('No data for this period.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('shows the chart when there are points', async () => {
    await show('success', points);
    expect(screen.getByLabelText('Price chart')).toBeOnTheScreen();
    expect(screen.queryByText('No data for this period.')).toBeNull();
  });
});
