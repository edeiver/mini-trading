import type { TextStyle } from 'react-native';

// Source: mini_trading_design_system.md (typography).
// Font family names match the @expo-google-fonts exports, which are loaded in the root layout.
// Each weight is its own family. We set no `fontWeight`, because custom fonts with
// fontWeight render wrong on Android.
export const fontFamilies = {
  dmSansSemiBold: 'DMSans_600SemiBold',
  dmSansBold: 'DMSans_700Bold',
  plexSansRegular: 'IBMPlexSans_400Regular',
  plexSansMedium: 'IBMPlexSans_500Medium',
  plexSansSemiBold: 'IBMPlexSans_600SemiBold',
  plexMonoMedium: 'IBMPlexMono_500Medium',
  plexMonoSemiBold: 'IBMPlexMono_600SemiBold',
} as const;

export type TypographyToken = Pick<
  TextStyle,
  'fontFamily' | 'fontSize' | 'lineHeight' | 'letterSpacing'
>;

const f = fontFamilies;

export const typography = {
  displayLg: { fontFamily: f.dmSansBold, fontSize: 36, lineHeight: 42, letterSpacing: -0.75 },
  displayLgMobile: { fontFamily: f.dmSansBold, fontSize: 32, lineHeight: 38, letterSpacing: -0.5 },
  headlineLg: { fontFamily: f.dmSansBold, fontSize: 24, lineHeight: 30, letterSpacing: -0.25 },
  headlineMd: { fontFamily: f.dmSansSemiBold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  titleMd: { fontFamily: f.plexSansSemiBold, fontSize: 16, lineHeight: 22, letterSpacing: 0 },
  bodyMd: { fontFamily: f.plexSansRegular, fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  bodySm: { fontFamily: f.plexSansRegular, fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
  labelLg: { fontFamily: f.plexSansSemiBold, fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
  labelMd: { fontFamily: f.plexSansSemiBold, fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  labelSm: { fontFamily: f.plexSansMedium, fontSize: 11, lineHeight: 14, letterSpacing: 0.3 },
  monoMd: { fontFamily: f.plexMonoSemiBold, fontSize: 15, lineHeight: 20, letterSpacing: 0.2 },
  monoSm: { fontFamily: f.plexMonoMedium, fontSize: 13, lineHeight: 18, letterSpacing: 0.1 },
} satisfies Record<string, TypographyToken>;

// Design "Numbers & alignment": prices and % changes use tabular numerals.
export const tabularNums: Pick<TextStyle, 'fontVariant'> = { fontVariant: ['tabular-nums'] };
