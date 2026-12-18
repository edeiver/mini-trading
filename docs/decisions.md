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

## Mock REST server: Express
- **Decision:** the mock REST API in `/server` runs on Express 5.
- **Options considered:** Express; plain `node:http` (no dependencies, but routing, query parsing and error handling written by hand); Fastify.
- **Why:** Express is the de facto standard, so any reviewer or teammate already knows it, and I have used it in production before. That keeps the server code boring and quick to extend.
- **Trade-off:** one more dependency (Express and its tree, plus a lockfile) for only three routes. The server is no longer zero-dependency, and CI now runs `npm ci`.
