# Decisions
Each entry: decision → options considered → why → trade-off.

## Styling: StyleSheet + typed theme tokens
- **Decision:** style with React Native `StyleSheet`; every value comes from typed tokens in `src/theme` (`useTheme`, `useThemedStyles`).
- **Options considered:** StyleSheet with tokens; NativeWind (Tailwind for RN); a theming library (Restyle, Tamagui).
- **Why:** StyleSheet ships with React Native, so there is nothing to install, and any developer on the team knows it. All values live in the theme, so dark mode is just a theme switch.
- **Trade-off:** the Tailwind values from the design are translated by hand.

## Mock history: seeded and deterministic
- **Decision:** the server builds price history from a fixed seed per symbol + period (FNV-1a hash → mulberry32 PRNG), walking back from the current price. The 1D series starts at the open and stays within the day low/high.
- **Options considered:** a seeded generator; a new random series on every request; hand-written fixture files per stock and period.
- **Why:** with a seed, each stock and period always gives the same chart, so it doesn't change on reload and the tests are repeatable. Hand-written points would mean 32 files (8 stocks × 4 periods).
- **Trade-off:** the history is made up and doesn't follow the live prices.
