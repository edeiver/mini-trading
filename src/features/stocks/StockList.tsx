// The Markets list: a card of rows under a section header, padded so the tab bar never covers it.
import { useCallback, useMemo } from 'react';
import { FlatList, type ListRenderItem, View, type ViewStyle } from 'react-native';

import { SectionHeader } from '../../components/SectionHeader';
import { useTabBarSpace } from '../../components/FloatingTabBar';
import { makeStyles, useThemedStyles } from '../../theme';
import { StockRowView } from './StockRowView';
import type { StockSummary } from './types';

type StockListProps = { stocks: StockSummary[] };

const createStyles = makeStyles(({ colors, spacing }) => ({
  list: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.pageMargin, paddingTop: spacing.gutterLg },
  header: { marginBottom: spacing.gutterMd },
}));

// The tab bar space depends on the device inset, so this style is built at runtime.
const withBottomSpace = (paddingBottom: number): ViewStyle => ({ paddingBottom });

// Stars do nothing yet: the watchlist store arrives in step 17.
const noopToggle = () => {};

const keyExtractor = (stock: StockSummary) => stock.symbol;

export function StockList({ stocks }: StockListProps) {
  const styles = useThemedStyles(createStyles);
  const bottomSpace = useTabBarSpace();
  const lastIndex = stocks.length - 1;

  const renderItem = useCallback<ListRenderItem<StockSummary>>(
    ({ item, index }) => (
      <StockRowView
        stock={item}
        isFirst={index === 0}
        isLast={index === lastIndex}
        isStarred={false}
        onToggleStar={noopToggle}
      />
    ),
    [lastIndex],
  );
  const contentStyle = useMemo(
    () => [styles.content, withBottomSpace(bottomSpace)],
    [styles, bottomSpace],
  );
  const header = (
    <View style={styles.header}>
      <SectionHeader title="US Stocks" meta={`${stocks.length} equities`} />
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
