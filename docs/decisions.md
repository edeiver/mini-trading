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

## Money formatting: regex and integers, not Intl
- **Decision:** prices, percentages and market caps are built by hand in `src/utils/money.ts` (integer math, `padStart`, one regex for thousands). No `Intl` or `toLocaleString`.
- **Options considered:** `Intl.NumberFormat`; hand-built with regex; a library such as numeral or dinero.js.
- **Why:** `Intl` is not available the same way in every React Native version, and I want the text identical on Android and iOS. Regex and integers give the same output everywhere.
- **Trade-off:** more code and tests to maintain (rounding, negatives, zero, units, invalid input), and only en-US.

## Data fetching: native fetch + a small useRequest hook
- **Decision:** REST calls use the native `fetch` through `src/services/http.ts`, and a small `useRequest` hook (`src/hooks/useRequest.ts`) gives loading, error, retry and cancellation.
- **Options considered:** native fetch + `useRequest`; TanStack Query; SWR.
- **Why:** I only want to use what I can explain and defend. The hook gives the app what it needs (loading, error, retry, cancellation) without adding a library.
- **Trade-off:** no cache and no automatic refetch. If the app needs them, I have to write them myself (for example a per-period history cache for the chart).

## Client state: Zustand for the watchlist (and later live prices)
- **Decision:** the starred symbols live in a Zustand store (`src/features/watchlist/watchlistStore.ts`), saved with the `persist` middleware on AsyncStorage.
- **Options considered:** Zustand; React Context; Redux Toolkit.
- **Why:** Markets and Watchlist need the same data, the favorites, and a store shares it without passing it through props from one screen to the other. Each row subscribes only to its own symbol, so starring one stock re-renders that row and not the whole list.
- **Trade-off:** one more dependency for something Context could also do, but Context would re-render more.

## Not done: "Browse Markets" button in the empty watchlist
- **Decision:** the empty Watchlist shows the icon, title and text only. The "Browse Markets" button from `watchlist-empty.png` is not built. It goes to the README "Not done / next steps" list.
- **Options considered:** no button (5 files); add the button (6 files: `StateMessage` gets an optional action label and handler, and the screen navigates with expo-router); duplicate the page frame to stay at 4 files.
- **Why:** `StateMessage` hardcodes its button as "Retry", so the design button needs a change to a shared component plus navigation, and that goes over the 4-source-files-per-step limit. The brief asks for a watchlist with the stars reflected across the app, not for this shortcut, and the Markets tab is one tap away in the tab bar.
- **Trade-off:** the empty state does not match the screenshot exactly, and a new user has no direct button to go to Markets.

## Live prices: one WebSocket for the whole app, with counted subscriptions
- **Decision:** the app opens a single WebSocket (`src/features/live/socketClient.ts`). Each screen subscribes by symbol, and the client keeps a count of how many rows use each symbol. It tells the server about a symbol when the first row asks for it, and drops it only when the last row leaves.
- **Options considered:** one socket for the whole app with counted subscriptions; one socket per screen; one socket per symbol.
- **Why:** one socket per screen costs battery and data, and the server would send the same prices several times. With a count, Markets and Watchlist can show the same symbol at the same time, and the server only hears "I no longer need it" when the last row is gone.
- **Trade-off:** I have to write and test the counting and the reconnection logic myself (backoff, resubscribing, background handling) instead of getting them from a library.

## Chart: SVG with react-native-svg and our own math, not a chart library
- **Decision:** the detail chart is drawn with `react-native-svg` and our own pure functions (`src/utils/chartPath.ts` for the coordinates and paths, `src/features/stocks/PriceChart.tsx` for the drawing). No chart library is installed.
- **Options considered:** `react-native-svg` with our own functions; a chart library (for example Victory Native or react-native-chart-kit); drawing with Skia.
- **Why:** one dependency fewer, and I control exactly how the chart is drawn. The math is plain functions, so I can test it with pure unit tests, including the edge cases (empty, one point, flat series).
- **Trade-off:** I have to write and test the coordinate math and the edge cases myself, and I get nothing ready-made, such as gestures or animations.
