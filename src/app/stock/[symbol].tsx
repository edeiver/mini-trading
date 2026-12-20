// Stock detail route: header with back and star, then loading, error, not found or the stock.
import { useCanGoBack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { StateMessage } from '../../components/StateMessage';
import { DetailHeader } from '../../features/stocks/DetailHeader';
import { useStockDetail } from '../../features/stocks/useStockDetail';
import { useIsStarred, useToggleStar } from '../../features/watchlist/watchlistStore';
import { makeStyles, useTheme, useThemedStyles } from '../../theme';

const createStyles = makeStyles(({ colors }) => ({
  page: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
}));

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
