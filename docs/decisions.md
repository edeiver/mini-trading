# Decisions
Each entry: decision → options considered → why → trade-off.

## Styling: StyleSheet + typed theme tokens
- **Decision:** style with React Native `StyleSheet`; every value comes from typed tokens in `src/theme` (`useTheme`, `useThemedStyles`).
- **Options considered:** StyleSheet with tokens; NativeWind (Tailwind for RN); a theming library (Restyle, Tamagui).
- **Why:** StyleSheet ships with React Native, so there is nothing to install, and any developer on the team knows it. All values live in the theme, so dark mode is just a theme switch.
- **Trade-off:** the Tailwind values from the design are translated by hand.
