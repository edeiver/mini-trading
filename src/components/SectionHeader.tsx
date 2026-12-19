// Section title on the left, small meta text on the right ("US Stocks" / "8 equities").
import { memo } from 'react';
import { Text, View } from 'react-native';

import { makeStyles, useThemedStyles } from '../theme';

type SectionHeaderProps = { title: string; meta: string };

const createStyles = makeStyles(({ colors, typography, tabularNums, spacing }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.gutterXs,
  },
  title: { ...typography.titleMd, color: colors.onSurface },
  meta: { ...typography.bodySm, ...tabularNums, color: colors.onSurfaceVariant },
}));

export const SectionHeader = memo(function SectionHeader({ title, meta }: SectionHeaderProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.row}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.meta}>{meta}</Text>
    </View>
  );
});
