import { beforeEach, describe, expect, it } from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { usePriceStore } from '../features/live/priceStore';
import { AppHeader } from './AppHeader';

const metrics = {
  frame: { x: 0, y: 0, width: 320, height: 640 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

describe('AppHeader', () => {
  beforeEach(() => {
    usePriceStore.setState({ prices: {}, status: 'syncing' });
  });

  it('shows the real connection state in the badge', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <AppHeader />
      </SafeAreaProvider>,
    );
    expect(screen.getByText('Syncing')).toBeOnTheScreen();

    await act(async () => usePriceStore.getState().setStatus('live'));
    expect(screen.getByText('Live')).toBeOnTheScreen();

    await act(async () => usePriceStore.getState().setStatus('offline'));
    expect(screen.getByText('Offline')).toBeOnTheScreen();
  });
});
