// Source: docs/design/stitch_mini_trading_mobile_app/mini_trading_design_system.md (colors).
// Keys are the yaml role names in camelCase. Values are copied as-is.

export type ColorTokens = {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  gain: string;
  onGain: string;
  gainContainer: string;
  onGainContainer: string;
  loss: string;
  onLoss: string;
  lossContainer: string;
  onLossContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  background: string;
  onBackground: string;
  surface: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  inverseSurface: string;
  inverseOnSurface: string;
};

export const lightColors: ColorTokens = {
  primary: '#1D4ED8',
  onPrimary: '#FFFFFF',
  primaryContainer: '#CAD3FF',
  onPrimaryContainer: '#002682',
  secondary: '#4D5566',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#E8ECF4',
  onSecondaryContainer: '#141824',
  gain: '#0F7B45',
  onGain: '#FFFFFF',
  gainContainer: '#E6F4EC',
  onGainContainer: '#084C2A',
  loss: '#C81E1E',
  onLoss: '#FFFFFF',
  lossContainer: '#FDECEC',
  onLossContainer: '#7F1D1D',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',
  background: '#F6F8FC',
  onBackground: '#141824',
  surface: '#F6F8FC',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#EFF2F8',
  surfaceContainer: '#E8ECF4',
  surfaceContainerHigh: '#E0E5F0',
  onSurface: '#141824',
  onSurfaceVariant: '#4D5566',
  outline: '#767E91',
  outlineVariant: '#DCE1EC',
  inverseSurface: '#1E2230',
  inverseOnSurface: '#F0F3FA',
};

export const darkColors: ColorTokens = {
  primary: '#B7C4FF',
  onPrimary: '#002682',
  primaryContainer: '#1D4ED8',
  onPrimaryContainer: '#CAD3FF',
  secondary: '#A8B0C4',
  onSecondary: '#141824',
  secondaryContainer: '#282C38',
  onSecondaryContainer: '#E2E4EE',
  gain: '#34D399',
  onGain: '#022C22',
  gainContainer: '#064E3B',
  onGainContainer: '#A7F3D0',
  loss: '#F87171',
  onLoss: '#450A0A',
  lossContainer: '#7F1D1D',
  onLossContainer: '#FECACA',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  background: '#11131B',
  onBackground: '#E2E4EE',
  surface: '#11131B',
  surfaceContainerLowest: '#0C0E16',
  surfaceContainerLow: '#1A1B23',
  surfaceContainer: '#1E1F27',
  surfaceContainerHigh: '#282932',
  onSurface: '#E2E4EE',
  onSurfaceVariant: '#A8B0C4',
  outline: '#74798A',
  outlineVariant: '#2A2D3B',
  inverseSurface: '#E2E4EE',
  inverseOnSurface: '#141824',
};
