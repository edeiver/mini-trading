import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import type { Tick } from './messages';
import { usePriceStore } from './priceStore';
import type { ConnectionStatus } from './socketClient';
import { useLiveConnection } from './useLiveConnection';

// The real client is replaced by a fake that records calls and keeps the listeners.
const mockClient = {
  connect: jest.fn(),
  disconnect: jest.fn(),
  batchListener: null as ((batch: Tick[]) => void) | null,
  statusListener: null as ((status: ConnectionStatus) => void) | null,
  stopBatches: jest.fn(),
  stopStatus: jest.fn(),
};

jest.mock('./socketClient', () => ({
  socketClient: {
    connect: () => mockClient.connect(),
    disconnect: () => mockClient.disconnect(),
    onBatch: (listener: (batch: Tick[]) => void) => {
      mockClient.batchListener = listener;
      return mockClient.stopBatches;
    },
    onStatus: (listener: (status: ConnectionStatus) => void) => {
      mockClient.statusListener = listener;
      return mockClient.stopStatus;
    },
  },
}));

describe('useLiveConnection', () => {
  const initialState = AppState.currentState;
  const remove = jest.fn();
  let changeHandler: ((state: AppStateStatus) => void) | null = null;

  beforeEach(() => {
    jest.clearAllMocks();
    changeHandler = null;
    usePriceStore.setState({ prices: {}, status: 'syncing' });
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      changeHandler = handler;
      return { remove };
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    AppState.currentState = initialState;
  });

  it('connects on mount', async () => {
    AppState.currentState = 'active';
    await renderHook(() => useLiveConnection());
    expect(mockClient.connect).toHaveBeenCalledTimes(1);
  });

  it('closes the socket in the background and opens it again when the app is active', async () => {
    AppState.currentState = 'active';
    await renderHook(() => useLiveConnection());
    changeHandler?.('background');
    expect(mockClient.disconnect).toHaveBeenCalledTimes(1);
    changeHandler?.('active');
    expect(mockClient.connect).toHaveBeenCalledTimes(2);
  });

  it('does not close the socket on inactive (an iOS transition)', async () => {
    AppState.currentState = 'active';
    await renderHook(() => useLiveConnection());
    changeHandler?.('inactive');
    expect(mockClient.disconnect).not.toHaveBeenCalled();
  });

  it('does not connect on mount while the app is in the background', async () => {
    AppState.currentState = 'background';
    await renderHook(() => useLiveConnection());
    expect(mockClient.connect).not.toHaveBeenCalled();
  });

  it('sends batches and statuses of the client to the store', async () => {
    await renderHook(() => useLiveConnection());
    mockClient.batchListener?.([{ symbol: 'AAPL', priceCents: 100, t: 1 }]);
    mockClient.statusListener?.('live');
    expect(usePriceStore.getState()).toMatchObject({ prices: { AAPL: 100 }, status: 'live' });
  });

  it('cleans up on unmount: listeners removed and socket closed', async () => {
    const { unmount } = await renderHook(() => useLiveConnection());
    mockClient.statusListener?.('live');
    await unmount();
    expect(usePriceStore.getState().status).toBe('syncing');
    expect(remove).toHaveBeenCalledTimes(1);
    expect(mockClient.stopBatches).toHaveBeenCalledTimes(1);
    expect(mockClient.stopStatus).toHaveBeenCalledTimes(1);
    expect(mockClient.disconnect).toHaveBeenCalledTimes(1);
  });
});
