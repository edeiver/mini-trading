// Header of the detail screen: back button, symbol and name in the middle, star on the right.
// It sits below the top safe area. Without `onToggleStar` the star slot stays empty (keeps the title centered).
import { MaterialIcons } from '@expo/vector-icons';
import { memo, useMemo } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, sizes, useTheme, useThemedStyles } from '../../theme';
import { StarButton } from './StarButton';

type DetailHeaderProps = {
  symbol: string;
  name: string;
  onBack: () => void;
  isStarred: boolean;
  onToggleStar?: (symbol: string) => void;
};

const createStyles = makeStyles(({ colors, typography, spacing }) => ({
  safeTop: { backgroundColor: colors.surface },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.gutterXs,
    paddingVertical: spacing.gutterSm,
    borderBottomWidth: sizes.border,
    borderBottomColor: colors.outlineVariant,
    backgroundColor: colors.surface,
  },
  slot: { width: sizes.touchTarget, height: sizes.touchTarget },
  back: { alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, alignItems: 'center' },
  symbol: { ...typography.monoMd, color: colors.onSurface },
  name: { ...typography.bodySm, color: colors.onSurfaceVariant },
}));

// The inset depends on the device, so this style is built at runtime, once per inset value.
const belowTopInset = (top: number): ViewStyle => ({ paddingTop: top });

export const DetailHeader = memo(function DetailHeader({
  symbol,
  name,
  onBack,
  isStarred,
  onToggleStar,
}: DetailHeaderProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { top } = useSafeAreaInsets();
  const inset = useMemo(() => belowTopInset(top), [top]);

  return (
    <View style={[styles.safeTop, inset]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to Markets"
          onPress={onBack}
          style={[styles.slot, styles.back]}
        >
          <MaterialIcons name="arrow-back" size={sizes.headerIcon} color={colors.onSurface} />
        </Pressable>
        <View style={styles.title}>
          <Text style={styles.symbol} accessibilityRole="header">
            {symbol}
          </Text>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
        </View>
        {onToggleStar ? (
          <StarButton symbol={symbol} isStarred={isStarred} onToggle={onToggleStar} />
        ) : (
          <View style={styles.slot} />
        )}
      </View>
    </View>
  );
});
