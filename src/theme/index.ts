import { useMemo } from 'react';
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { darkColors, lightColors, type ColorTokens } from './colors';
import { tabularNums, typography } from './typography';
import { motion, radius, shadow, sizes, spacing } from './tokens';

export type ColorScheme = 'light' | 'dark';

export type Theme = {
  scheme: ColorScheme;
  colors: ColorTokens;
  typography: typeof typography;
  tabularNums: typeof tabularNums;
  spacing: typeof spacing;
  radius: typeof radius;
  motion: typeof motion;
  sizes: typeof sizes;
  shadow: typeof shadow;
};

const shared = { typography, tabularNums, spacing, radius, motion, sizes, shadow };

export const themes: Record<ColorScheme, Theme> = {
  light: { scheme: 'light', colors: lightColors, ...shared },
  dark: { scheme: 'dark', colors: darkColors, ...shared },
};

// Light is forced until the dark-mode step; then this reads the system color scheme.
export function useTheme(): Theme {
  return themes.light;
}

type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

// Declares a style factory at module level, keeping literal types such as flexDirection: 'row'.
// Always define factories with makeStyles outside the component: an inline arrow is a new
// function on every render and would rebuild the StyleSheet each time.
export const makeStyles = <T extends NamedStyles>(factory: (theme: Theme) => T) => factory;

// Builds a StyleSheet from the theme, made again only when the theme changes.
export function useThemedStyles<T extends NamedStyles>(
  factory: (theme: Theme) => T,
): Readonly<T> {
  const theme = useTheme();
  return useMemo(() => StyleSheet.create(factory(theme)), [factory, theme]);
}

export { darkColors, lightColors, type ColorTokens } from './colors';
export { fontFamilies, tabularNums, typography, type TypographyToken } from './typography';
export { motion, radius, shadow, sizes, spacing, type Bezier } from './tokens';
