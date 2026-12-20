import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useWatchlistStore } from './watchlistStore';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const { toggle } = useWatchlistStore.getState();
const isStarred = (symbol: string) => Boolean(useWatchlistStore.getState().starred[symbol]);

describe('watchlist store', () => {
  beforeEach(async () => {
    jest.restoreAllMocks();
    await AsyncStorage.clear();
    useWatchlistStore.setState({ starred: {}, hydrated: false });
  });

  it('stars a symbol on the first toggle', () => {
    toggle('AAPL');
    expect(isStarred('AAPL')).toBe(true);
    expect(isStarred('MSFT')).toBe(false);
  });

  it('unstars it on the second toggle', () => {
    toggle('AAPL');
    toggle('AAPL');
    expect(isStarred('AAPL')).toBe(false);
  });

  it('saves the stars and gets them back after a restart', async () => {
    toggle('AAPL');
    toggle('MSFT');
    const saved = await AsyncStorage.getItem('watchlist');
    expect(JSON.parse(saved ?? '{}').state).toEqual({ starred: { AAPL: true, MSFT: true } });

    // Resetting the store writes an empty list too, so put the saved data back, as after a restart.
    useWatchlistStore.setState({ starred: {}, hydrated: false });
    await AsyncStorage.setItem('watchlist', saved ?? '');
    await useWatchlistStore.persist.rehydrate();
    expect(isStarred('AAPL')).toBe(true);
    expect(isStarred('MSFT')).toBe(true);
    expect(useWatchlistStore.getState().hydrated).toBe(true);
  });

  it('does not save the hydrated flag', async () => {
    toggle('AAPL');
    const saved = await AsyncStorage.getItem('watchlist');
    expect(JSON.parse(saved ?? '{}').state).not.toHaveProperty('hydrated');
  });

  it('is hydrated with no stars when reading the storage fails', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk error'));
    await useWatchlistStore.persist.rehydrate();
    expect(useWatchlistStore.getState().hydrated).toBe(true);
    expect(useWatchlistStore.getState().starred).toEqual({});

    toggle('AAPL');
    const saved = await AsyncStorage.getItem('watchlist');
    expect(JSON.parse(saved ?? '{}').state).toEqual({ starred: { AAPL: true } });
  });
});
