// Pill button on the primary color, with an optional leading icon.
import { MaterialIcons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, Text } from 'react-native';

import { makeStyles, sizes, useTheme, useThemedStyles } from '../theme';

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  icon?: keyof typeof MaterialIcons.glyphMap;
};

const createStyles = makeStyles(({ colors, typography, spacing, radius }) => ({
  button: {
    minHeight: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gutterSm,
    paddingHorizontal: spacing.gutterXl,
    paddingVertical: spacing.gutterSm,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  label: { ...typography.labelLg, color: colors.onPrimary },
}));

export const PrimaryButton = memo(function PrimaryButton({ label, onPress, icon }: PrimaryButtonProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.button}>
      {icon ? <MaterialIcons name={icon} size={sizes.buttonIcon} color={colors.onPrimary} /> : null}
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
});
