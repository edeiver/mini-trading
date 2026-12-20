// Centered message for error and empty states: icon circle, title, text and an optional Retry button.
// The button shows only when `onRetry` is passed. `announce` makes screen readers read the message.
import { MaterialIcons } from '@expo/vector-icons';
import { memo } from 'react';
import { Text, View } from 'react-native';

import { makeStyles, sizes, useTheme, useThemedStyles } from '../theme';
import { PrimaryButton } from './PrimaryButton';

type StateMessageProps = {
  title: string;
  text: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  onRetry?: () => void;
  announce?: boolean;
  tone?: 'error' | 'neutral';
};

const createStyles = makeStyles(({ colors, typography, spacing, radius }) => ({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gutterLg,
    paddingHorizontal: spacing.gutterXl,
    paddingVertical: spacing.section,
  },
  circle: {
    width: sizes.messageIconCircle,
    height: sizes.messageIconCircle,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  errorCircle: { backgroundColor: colors.errorContainer },
  neutralCircle: { backgroundColor: colors.surfaceContainer },
  copy: { alignItems: 'center', gap: spacing.gutterXs },
  title: { ...typography.headlineMd, color: colors.onSurface, textAlign: 'center' },
  text: { ...typography.bodyMd, color: colors.onSurfaceVariant, textAlign: 'center' },
}));

export const StateMessage = memo(function StateMessage({
  title,
  text,
  icon,
  onRetry,
  announce = false,
  tone = 'error',
}: StateMessageProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const iconColor = tone === 'error' ? colors.onErrorContainer : colors.onSurfaceVariant;

  return (
    <View testID="state-message" style={styles.container} aria-live={announce ? 'polite' : undefined}>
      <View
        style={[styles.circle, tone === 'error' ? styles.errorCircle : styles.neutralCircle]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <MaterialIcons name={icon} size={sizes.messageIcon} color={iconColor} />
      </View>
      <View style={styles.copy}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.text}>{text}</Text>
      </View>
      {onRetry ? <PrimaryButton label="Retry" icon="refresh" onPress={onRetry} /> : null}
    </View>
  );
});
