// Star toggle for one stock. It holds no state: the parent says if it is starred and what a press does.
import { MaterialIcons } from '@expo/vector-icons';
import { memo, useCallback } from 'react';
import { Pressable } from 'react-native';

import { makeStyles, sizes, useTheme, useThemedStyles } from '../../theme';

type StarButtonProps = { symbol: string; isStarred: boolean; onToggle: (symbol: string) => void };

const createStyles = makeStyles(({ radius }) => ({
  button: {
    minWidth: sizes.touchTarget,
    minHeight: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
}));

export const StarButton = memo(function StarButton({ symbol, isStarred, onToggle }: StarButtonProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const handlePress = useCallback(() => onToggle(symbol), [onToggle, symbol]);
  const label = isStarred ? `Remove ${symbol} from watchlist` : `Add ${symbol} to watchlist`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isStarred }}
      onPress={handlePress}
      style={styles.button}
    >
      <MaterialIcons
        name={isStarred ? 'star' : 'star-border'}
        size={sizes.headerIcon}
        color={isStarred ? colors.primary : colors.onSurfaceVariant}
      />
    </Pressable>
  );
});
