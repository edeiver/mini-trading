// Markets screen: picks what to show from the request status (loading, error, empty or the list).
import { useCallback, useMemo, type ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';

import { useTabBarSpace } from '../../components/FloatingTabBar';
import { SectionHeader } from '../../components/SectionHeader';
import { StateMessage } from '../../components/StateMessage';
import { StockList } from '../../features/stocks/StockList';
import { StockListSkeleton } from '../../features/stocks/StockListSkeleton';
import { useStocks } from '../../features/stocks/useStocks';
import { useWatchlistHydrated } from '../../features/watchlist/watchlistStore';
import { makeStyles, useThemedStyles } from '../../theme';

const createStyles = makeStyles(({ colors, spacing }) => ({
  page: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterLg,
  },
  header: { marginBottom: spacing.gutterMd },
}));

// The tab bar space depends on the device inset, so this style is built at runtime.
const withBottomSpace = (paddingBottom: number): ViewStyle => ({ paddingBottom });

// Same page frame as the list: section header on top, then the state.
function StatePage({ meta, children }: { meta: string; children: ReactNode }) {
  const styles = useThemedStyles(createStyles);
  const bottomSpace = useTabBarSpace();
  const space = useMemo(() => withBottomSpace(bottomSpace), [bottomSpace]);

  return (
    <View style={[styles.page, space]}>
      <View style={styles.header}>
        <SectionHeader title="US Stocks" meta={meta} />
      </View>
      {children}
    </View>
  );
}

export default function Markets() {
  const { status, stocks, retry } = useStocks();
  const hydrated = useWatchlistHydrated();
  const handleRetry = useCallback(() => retry(), [retry]);

  // Wait for the saved stars too, so no row shows a wrong star.
  if (status === 'loading' || !hydrated) {
    return (
      <StatePage meta="Loading prices">
        <StockListSkeleton />
      </StatePage>
    );
  }
  if (status === 'error') {
    return (
      <StatePage meta="">
        <StateMessage
          icon="cloud-off"
          title="Unable to load live prices"
          text="Check your internet connection and try refreshing the market feed."
          onRetry={handleRetry}
          announce
        />
      </StatePage>
    );
  }
  if (stocks.length === 0) {
    return (
      <StatePage meta="0 equities">
        <StateMessage
          icon="show-chart"
          tone="neutral"
          title="No stocks available"
          text="There are no stocks to show right now."
        />
      </StatePage>
    );
  }
  return <StockList stocks={stocks} />;
}
