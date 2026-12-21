// Stock detail route: header with back and star, then loading, error, not found or the stock.
import { useCanGoBack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { StateMessage } from '../../components/StateMessage';
import { useConnectionStatus } from '../../features/live/priceStore';
import { useDisplayPrice, useLiveSubscription } from '../../features/live/useDisplayPrice';
import { DetailHeader } from '../../features/stocks/DetailHeader';
import { ChartCard } from '../../features/stocks/ChartCard';
import { PriceHeader } from '../../features/stocks/PriceHeader';
import type { Period, StockDetail as StockDetailData } from '../../features/stocks/types';
import { useStockHistory } from '../../features/stocks/useStockHistory';
import { useStockDetail } from '../../features/stocks/useStockDetail';
import { useIsStarred, useToggleStar } from '../../features/watchlist/watchlistStore';
import { makeStyles, useTheme, useThemedStyles } from '../../theme';

const createStyles = makeStyles(({ colors, spacing }) => ({
  page: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { gap: spacing.gutterXl, paddingHorizontal: spacing.pageMargin, paddingTop: spacing.gutterXl },
}));

// Owns the selected period and loads its history. A new period drops the old points at once.
function HistoryChart({ symbol }: { symbol: string }) {
  const [period, setPeriod] = useState<Period>('1D');
  const { status, points, retry } = useStockHistory(symbol, period);

  return (
    <ChartCard
      period={period}
      onPeriodChange={setPeriod}
      status={status}
      points={points}
      onRetry={retry}
    />
  );
}

// Joins the loaded stock to the live feed: keeps its symbol subscribed and shows the live price
// (the REST price until the first tick), like the list rows.
function LivePriceHeader({ stock }: { stock: StockDetailData }) {
  useLiveSubscription(stock.symbol);
  const priceCents = useDisplayPrice(stock.symbol, stock.priceCents);
  const status = useConnectionStatus();

  return (
    <PriceHeader
      exchange={stock.exchange}
      priceCents={priceCents}
      prevCloseCents={stock.prevCloseCents}
      status={status}
    />
  );
}

// A route param is a string, or a list when the URL repeats it.
const readSymbol = (value: string | string[] | undefined): string =>
  (Array.isArray(value) ? value[0] : value)?.toUpperCase() ?? '';

export default function StockDetail() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const symbol = readSymbol(useLocalSearchParams<{ symbol?: string | string[] }>().symbol);
  const { status, stock, retry } = useStockDetail(symbol);
  const isStarred = useIsStarred(symbol);
  const onToggleStar = useToggleStar();
  const handleBack = useCallback(() => {
    // Opened from a link there is nothing to go back to: go to Markets instead.
    if (canGoBack) router.back();
    else router.replace('/');
  }, [canGoBack, router]);

  return (
    <View style={styles.page}>
      <DetailHeader
        symbol={symbol}
        name={stock?.name ?? ''}
        onBack={handleBack}
        isStarred={isStarred}
        onToggleStar={status === 'notFound' ? undefined : onToggleStar}
      />
      {status === 'loading' ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="Loading" />
        </View>
      ) : null}
      {stock ? (
        <View style={styles.content}>
          <LivePriceHeader stock={stock} />
          <HistoryChart symbol={stock.symbol} />
        </View>
      ) : null}
      {status === 'error' ? (
        <StateMessage
          icon="cloud-off"
          title="Unable to load this stock"
          text="Check your internet connection and try again."
          onRetry={retry}
          announce
        />
      ) : null}
      {status === 'notFound' ? (
        <StateMessage
          icon="search-off"
          tone="neutral"
          title="Stock not found"
          text={`There is no stock with the symbol ${symbol}.`}
        />
      ) : null}
    </View>
  );
}
