// The starred symbols, saved on the device. `hydrated` tells when the saved data has been read.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type WatchlistState = {
  starred: Record<string, true>;
  hydrated: boolean;
  toggle: (symbol: string) => void;
};

export const useWatchlistStore = create<WatchlistState>()(
  persist(
    (set) => ({
      starred: {},
      hydrated: false,
      toggle: (symbol) =>
        set(({ starred }) => {
          const { [symbol]: wasStarred, ...rest } = starred;
          return { starred: wasStarred ? rest : { ...starred, [symbol]: true } };
        }),
    }),
    {
      name: 'watchlist',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ starred }) => ({ starred }),
      // Runs after a good read and after a failed one (then `starred` stays empty): never stuck loading.
      onRehydrateStorage: () => () => useWatchlistStore.setState({ hydrated: true }),
    },
  ),
);

export const useIsStarred = (symbol: string): boolean =>
  useWatchlistStore((state) => Boolean(state.starred[symbol]));

export const useToggleStar = () => useWatchlistStore((state) => state.toggle);

export const useWatchlistHydrated = (): boolean => useWatchlistStore((state) => state.hydrated);

export const useStarredSymbols = () => useWatchlistStore((state) => state.starred);
