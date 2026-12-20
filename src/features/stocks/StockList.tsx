// The Markets list: a card of rows under a section header, padded so the tab bar never covers it.
import { useCallback, useMemo } from 'react';
import { FlatList, type ListRenderItem, View, type ViewStyle } from 'react-native';

import { SectionHeader } from '../../components/SectionHeader';
import { useTabBarSpace } from '../../components/FloatingTabBar';
import { makeStyles, useThemedStyles } from '../../theme';
import { useToggleStar } from '../watchlist/watchlistStore';
import { StockRow } from './StockRow';
import type { StockSummary } from './types';

type StockListProps = { title: string; meta: string; stocks: StockSummary[] };

const createStyles = makeStyles(({ colors, spacing }) => ({
  list: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.pageMargin, paddingTop: spacing.gutterLg },
  header: { marginBottom: spacing.gutterMd },
}));

// The tab bar space depends on the device inset, so this style is built at runtime.
const withBottomSpace = (paddingBottom: number): ViewStyle => ({ paddingBottom });

const keyExtractor = (stock: StockSummary) => stock.symbol;

export function StockList({ title, meta, stocks }: StockListProps) {
  const styles = useThemedStyles(createStyles);
  const bottomSpace = useTabBarSpace();
  const onToggleStar = useToggleStar();
  const lastIndex = stocks.length - 1;

  const renderItem = useCallback<ListRenderItem<StockSummary>>(
    ({ item, index }) => (
      <StockRow
        stock={item}
        isFirst={index === 0}
        isLast={index === lastIndex}
        onToggleStar={onToggleStar}
      />
    ),
    [lastIndex, onToggleStar],
  );
  const contentStyle = useMemo(
    () => [styles.content, withBottomSpace(bottomSpace)],
    [styles, bottomSpace],
  );
  const header = (
    <View style={styles.header}>
      <SectionHeader title={title} meta={meta} />
    </View>
  );

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={contentStyle}
      data={stocks}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={header}
    />
  );
}
