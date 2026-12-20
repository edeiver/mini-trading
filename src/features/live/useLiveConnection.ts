// Joins the socket client to the price store for the whole app. Used once, in the root layout.
// The socket is closed while the app is in the background and opened again when it comes back.
import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { usePriceStore } from './priceStore';
import { socketClient } from './socketClient';

function followAppState(state: AppStateStatus) {
  if (state === 'background') socketClient.disconnect();
  else if (state === 'active') socketClient.connect();
}

export function useLiveConnection() {
  useEffect(() => {
    const { applyBatch, setStatus } = usePriceStore.getState();
    const stopBatches = socketClient.onBatch(applyBatch);
    const stopStatus = socketClient.onStatus(setStatus);
    // `inactive` (iOS transition) and `unknown` do not close the socket: only a real background does.
    if (AppState.currentState !== 'background') socketClient.connect();
    const appState = AppState.addEventListener('change', followAppState);

    return () => {
      appState.remove();
      stopBatches();
      stopStatus();
      socketClient.disconnect();
      // The client is back at `syncing` but no longer tells the store: keep both the same.
      setStatus('syncing');
    };
  }, []);
}
