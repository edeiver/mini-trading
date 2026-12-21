# Mini Trading App — implementation plan

## Status at delivery
This file is the original plan, kept as written. It was not updated while building, so where it disagrees with the code, the code is right.

- **Done:** steps 1 to 26 and step 29 (README).
- **Not done:** step 27 (stats grid), step 28 (price flash) and step 30 (dark mode). The full list of what was not done or not tested is in the README, section "1. Not done and not tested".

Deviations from this plan:
- `useStockHistory` has no per-period cache, so going back to a period fetches it again. The mentions of a cache in this file (revision 2, the architecture notes, the testing section and the "done when" of steps 25 and 26) did not happen.
- The "Browse Markets" button on the empty Watchlist was not built (step 18). See `docs/decisions.md`.
- The component is `StateMessage` (`src/components/StateMessage.tsx`), not `MessageState`.
- `useLiveSubscription` is exported from `src/features/live/useDisplayPrice.ts`, not from its own file. The socket client has an extra file, `src/features/live/messages.ts`, that this plan does not list.
- `src/services/http.ts` has no `EXPO_PUBLIC_API_URL` override and no request timeout, and `src/services/config.ts` was never created. The base URL comes only from `Constants.expoConfig.hostUri`, with port 3000.
- Android on a real device was not tested.

## Context
Take-home for a trading app: a stock list with live socket prices, a stock detail with a live price and a chart by period (1D/1W/1M/1Y), and a starred watchlist that shows up across the app. The repo already has the AI setup (CLAUDE.md, ESLint size limits, a file-size hook, the code-reviewer agent and skills) and a blank Expo SDK 58 app (`src/app/_layout.tsx`, `src/app/index.tsx`). It is sized so every step touches ≤ 4 files and leaves the app running.

Decided with you:
- The detail screen shows the stats grid and the "NASDAQ · US Equity" label (they are in the screenshot).
- Chart: `react-native-svg` plus our own small chart.
- Server WebSocket: `ws` in `/server`.

## Revision 2: what changed after your review
| # | Your change | Where it shows up in the plan |
|---|---|---|
| 1 | No TanStack Query | REST goes through plain `fetch` and one shared `useRequest` hook (loading, error, retry, abort). `useStocks`, `useStockDetail` and `useStockHistory` are built on it. `useStockHistory` keeps a per-period cache (`Map<period, points>` in a ref), so going back to a period is instant. Libraries: 5 → 4 app packages |
| 2 | CI early | Step 2 adds `ci.yml` with app checks only. Step 4b adds the `/server` test job |
| 3 | Keep `npm run check` green | Step 4b excludes `/server` from the root jest (`testPathIgnorePatterns`) and from `tsconfig.json` (`exclude`) |
| 4 | Node 20+, no flags | The server is plain `.mjs` (ESM). `"engines": { "node": ">=20" }`. Tests use `node --test` |
| 5 | Icons | `@expo/vector-icons` from the first step that needs icons (step 11); no `expo-symbols`. Everything is checked on a **real Android phone in Expo Go** plus the iOS simulators |
| 6 | Price flash | Moved to step 28, after the stats grid. It is the first cut if time runs short (dark mode is always last) |
| 7 | Open questions answered | Shadow and fixed sizes are read from `code.html`. Flash lasts about 600 ms. The badge shows **Syncing only on the first connection**; after a drop it shows **Offline until it reconnects**, then Live |

---

## 1. Senior review of the first draft: what changed
| First draft | Problem | Final plan |
|---|---|---|
| Live prices merged into the list array | Every tick re-renders the whole FlatList | REST data stays static. Live prices sit in a Zustand store keyed by symbol, and each row container selects only its own symbol |
| Live prices kept in the same state as REST data | Same full re-render | Two layers: request hooks for REST; Zustand for high-frequency ticks |
| Redux Toolkit for everything | Boilerplate for 2 small stores | Zustand for live prices and watchlist; small fetch hooks for REST |
| Prices as floats | Float drift; breaks the formatting rule | Server sends **integer cents**. Change and % are computed in integers in one util; the formatter is the only place that builds strings |
| A socket per screen | Duplicate connections, subscriptions fight | One socket client with **ref-counted** subscriptions per symbol |
| `setState` on every message | 500 stocks at 1 tick/s each means 500 renders a second | Ticks are buffered and flushed into the store in one batched update per short interval |
| No lifecycle handling | Battery drain, stale prices after resume | AppState: close in background, reconnect and resubscribe on foreground; backoff with jitter |
| One error screen for everything | A socket drop wiped a loaded list | Error screen only on a failed first REST load. A socket drop keeps the last prices and shows Offline |
| `localhost` base URL | Fails on a real Android phone | Host taken from `Constants.expoConfig.hostUri` (the Metro LAN IP), with an `EXPO_PUBLIC_API_URL` override |
| Random history on each request | The chart changes shape on every refetch | Seeded RNG per symbol+period; last point anchored to the current price |
| A charting library | Heavy for one line + area | `react-native-svg` + a pure `buildChartPath()` we can test |
| Watchlist read before storage loads | Stars flash empty at start | Gate on the persist store's `hasHydrated` |
| Big steps | Large diffs, hidden UI bugs | ≤ 4 files per step, app running after each |

---

## 2. Architecture and folders
```
server/                      Node 20+ mock backend, plain ESM .mjs, own package.json (deps: express, ws)
  src/seed.json              8 stocks from the screenshot (symbol, name, exchange, prevClose, open, high, low, marketCap)
  src/history.mjs            seeded history per period (pure)
  src/market.mjs             random-walk tick generator (pure)
  src/http.mjs               REST routes on Express (`createApp({ stocks, now })`, clock injected)
  src/ws.mjs                 WebSocket: subscribe/unsubscribe, ~1 tick/s per symbol
  src/index.mjs              boot (listens on 0.0.0.0 so the phone can reach it)
src/
  app/                       routes only (Expo Router)
    _layout.tsx              fonts, safe area, live connection, root Stack
    (tabs)/_layout.tsx       Tabs + floating pill tab bar + shared header
    (tabs)/index.tsx         Markets
    (tabs)/watchlist.tsx     Watchlist
    stock/[symbol].tsx       Stock detail
  theme/                     tokens → colors (light/dark), typography, spacing, radius, motion, useTheme
  components/                shared presentational UI
  hooks/useRequest.ts        generic fetch state: loading / error / data / retry, aborts on unmount
  features/
    stocks/                  api, types, hooks, list + detail components
    watchlist/               store, hooks
    live/                    socket transport, client, price store, hooks
  services/                  config (base URL), http (fetch wrapper, timeout, typed errors)
  utils/                     money formatting, chart path math
```

### Mock backend contract
- `GET /stocks`: `{ stocks: [{ symbol, name, exchange, priceCents, prevCloseCents }] }`
- `GET /stocks/:symbol`: the same, plus `openCents, highCents, lowCents, marketCapCents`
- `GET /stocks/:symbol/history?period=1D|1W|1M|1Y`: `{ symbol, period, points: [{ t, priceCents }] }`
- Errors: `{ error: { code, message } }`. Unknown symbol → 404 `STOCK_NOT_FOUND`; missing or bad `period` → 400 `INVALID_PERIOD`; unknown route → 404 `ROUTE_NOT_FOUND`; malformed request (e.g. bad URL encoding) → 400 `BAD_REQUEST`; anything else → 500 `INTERNAL_ERROR`
- `WS /ws`: client sends `{type:"subscribe"|"unsubscribe", symbols}`; server sends `{type:"tick", symbol, priceCents, t}`. Symbols are case-insensitive like REST (ticks carry the uppercase symbol). Errors reply `{type:"error", code, message}` (`BAD_JSON`, `BAD_MESSAGE`, `UNKNOWN_SYMBOL`) and keep the socket open. Messages over 1 KB (`maxPayload`) close only that socket (1009)
- Bounded random walk in integer cents (never ≤ 0); day high and low follow the ticks; no artificial latency on REST
- Run with `cd server && npm install && npm start`. Stopping it shows the real error and Offline states

### REST hooks (no TanStack Query)
- `useRequest<T>(fn, deps)`: returns `{ data, status: 'loading'|'error'|'success', error, retry }`; uses an `AbortController` per call, aborts on unmount or when deps change, and ignores stale responses
- `useStocks()` and `useStockDetail(symbol)` wrap it
- `useStockHistory(symbol, period)` keeps a `Map<period, points>` in a ref per symbol. A cached period returns immediately; otherwise it fetches and stores the result. Retry refetches the current period only

### Socket client (`features/live`)
- `Transport` interface; the real one uses the global `WebSocket`, tests use a fake
- `SocketClient`: one instance; ref-counted `subscribe/unsubscribe`; resubscribes all active symbols on reconnect; exponential backoff with jitter (1 s → 30 s cap)
- **Status:** `syncing` only before the first successful open → `live` when open → `offline` after any drop, until the socket opens again → `live`
- `useLiveConnection()` in the root layout: connect on mount, close on AppState `background`, reconnect on `active`, clean up on unmount

### State
| Data | Where | Why |
|---|---|---|
| Stock list, detail | `useRequest`-based hooks (component state) | Request/response data, read by one screen at a time; no extra library |
| History by period | `useStockHistory` with a per-period cache in a ref | Switching back to a period is instant without a global cache |
| Live prices + connection status | Zustand `priceStore` | Per-symbol selectors; writes happen outside React and are batched |
| Watchlist | Zustand + `persist` (AsyncStorage) | One source of truth for the stars on all 3 screens; survives restarts |

Display price = live price ?? REST price (`useDisplayPrice(symbol)`).

### Performance
- `StockRow` (memo container) selects its own price and starred flag, then renders `StockRowView` (memo, presentational)
- FlatList: `keyExtractor`, stable `renderItem` and callbacks via `useCallback`, `getItemLayout` with a fixed row height
- Batched tick flush; the flash runs on the UI thread with Reanimated (already installed)
- 500+ stocks: only rows whose price changed re-render, and FlatList windowing limits mounted rows. *Next step:* subscribe only to visible rows

### UI and theme
- `src/theme` comes only from `mini_trading_design_system.md`: light + dark colors, fonts, spacing, radius, motion. Shadow and fixed sizes (row, chart, icons) are read from `code.html`. The price flash is ~600 ms (agreed with you)
- `useTheme()` plus `StyleSheet.create` factories memoized per theme; no literals, no inline styles. Light is forced until the dark-mode step
- States: skeleton (loading), error + Retry, empty watchlist + "Browse Markets", Offline badge with the last prices kept
- Safe areas: header uses the top inset; the floating tab bar sits above the bottom inset and lists get padding for it (Android gesture bar included)
- Accessibility: 44×44 star with label and state; period chips with `selected` state; rows labelled with name, price and change

---

## 3. Screens
1. **Markets** `(tabs)/index.tsx`: header + badge, "US Stocks · N equities", live list. States: loading, error + Retry
2. **Watchlist** `(tabs)/watchlist.tsx`: header, "Watchlist · N starred", starred rows with live prices; empty state with "Browse Markets"
3. **Stock detail** `stock/[symbol].tsx`: back / ticker + name / star, exchange + badge, live price + change "Today", chart card with periods, stats grid. States: loading, error + Retry, chart loading/error inside the card

## 4. Libraries (each needs your OK at its step; app packages via `npx expo install`)
| Library | For | Why |
|---|---|---|
| `zustand` | live prices, watchlist | Selector subscriptions re-render only the row that changed; `persist` middleware for AsyncStorage. Less boilerplate than Redux Toolkit; Context would re-render every consumer on each tick |
| `@react-native-async-storage/async-storage` | persist the watchlist | Ships in Expo Go; standard for small key-value data |
| `react-native-svg` | chart | Ships in Expo Go; one dependency; full control to match the design |
| `@expo/vector-icons` | star, trend line, cloud-off, refresh, back | Works the same on Android and iOS in Expo Go; has every icon the design uses |
| `@expo-google-fonts/dm-sans`, `/ibm-plex-sans`, `/ibm-plex-mono` | typography tokens | The fonts the design system names; loaded with `expo-font` (already installed) |
| `express` (only in `/server`, `npm install` there) | mock REST server | Routing, query parsing and a JSON error handler without writing them by hand; Node 20+ compatible |
| `ws` (only in `/server`, `npm install` there) | mock WebSocket server | Node has no WS server built in; `ws` is the standard, with no dependencies |

Not used: TanStack Query, Redux Toolkit, axios, socket.io, chart libraries, expo-symbols.

## 5. Components (one responsibility each)
**Shared (`src/components`)**
- `AppHeader`: logo, title and badge slot, with the top inset
- `StatusBadge`: Live / Syncing / Offline dot + label
- `SectionHeader`: section title + meta text
- `FloatingTabBar`: pill tab bar above the bottom inset
- `MessageState`: icon circle, title, body, optional action (error and empty states)
- `PrimaryButton`: pill button, optional icon, ≥ 44pt
- `StarButton`: 44×44 star toggle with a11y label and state
- `Skeleton`: one pulsing placeholder block

**Stocks (`features/stocks/components`)**
- `StockList`: FlatList with keyExtractor, getItemLayout and a card container
- `StockRow`: container joining the live price and watchlist state for one symbol
- `StockRowView`: presentational row
- `PriceChange`: signed change/% colored gain or loss
- `StockListSkeleton`: 7 skeleton rows
- `DetailHeader`: back, ticker + name, star
- `PriceHeader`: exchange label, big live price, change + "Today"
- `PriceChart`: SVG line + area + end dot + dashed gridlines
- `PeriodSelector`: segmented 1D / 1W / 1M / 1Y
- `ChartCard`: chart + its loading/error states + period selector
- `StatsGrid`: Open / Day High / Day Low / Market Cap
- `PriceFlash`: ~600 ms gain/loss background flash on change (optional step)

**Hooks and utils:** `useRequest`, `useStocks`, `useStockDetail`, `useStockHistory`, `useDisplayPrice`, `useLiveSubscription`, `useLiveConnection`, `useConnectionStatus`, `useWatchlist`, `useWatchlistStocks`; `money.ts`, `chartPath.ts`.

## 6. Testing
- Jest unit tests: `money`, `chartPath`, `useRequest` (loading → success/error, retry, abort), `useStockHistory` (cache hit is instant, no refetch), `watchlistStore`, `priceStore` (batching), `SocketClient` with a fake transport and fake timers (backoff, resubscribe, ref counts, Syncing → Live → Offline → Live)
- Server, `node --test`: `market.mjs` (bounded, integer cents), `history.mjs` (deterministic, last point = current price)
- Component tests: `StockRowView`, `MessageState`
- Manual on every UI step: iPhone SE sim, a large iPhone sim, and a **real Android phone in Expo Go**

## 7. CI
`.github/workflows/ci.yml`: step 2 runs `npm ci && npm run check` (app). Step 4b makes the app job read Node from `.nvmrc` (22) and adds a `server` job: `cd server && npm test` on a Node 20 + 22 matrix (`fail-fast: false`). Step 5 added the lockfile, so the server job now runs `npm ci` (with the npm cache keyed on `server/package-lock.json`).

---

## 8. Step by step (each ≤ 4 files; app runs after each; `feature-done` → your visual check → commit)
| # | Step | Files | Done when |
|---|---|---|---|
| 1 | Save plan | `docs/plan.md` | File matches the approved plan |
| 2 | CI (app checks) | `.github/workflows/ci.yml` | CI green on push |
| 3 | Theme tokens | `src/theme/colors.ts`, `typography.ts`, `tokens.ts`, `index.ts` | Every value traces to the design system or code.html |
| 4a | Server history | `server/package.json`, `server/src/seed.json`, `history.mjs`, `history.test.mjs` | `npm test` in /server passes on Node 20 |
| 4b | Isolate server + CI job | `.nvmrc` (22), `tsconfig.json` (exclude server), `ci.yml` (app job reads `.nvmrc`; server job on Node 20 + 22, fail-fast off). The Jest ignore was done in 4a | `npm run check` green; CI shows `app`, `server (node 20)`, `server (node 22)` |
| 5 | Server REST | `server/src/http.mjs`, `index.mjs`, `http.test.mjs` (+ `express`, lockfile, `npm start`, CI `npm ci`) | `curl` on `/stocks`, `/stocks/AAPL`, `/stocks/AAPL/history?period=1W` returns 200 JSON; unknown symbol → 404, bad or missing period → 400, both with `{error:{code,message}}` |
| 6a | Server ticks | `market.mjs`, `market.test.mjs`, `index.mjs` | Simulated prices behave like the real thing; REST shows live prices |
| 6b | Server WebSocket | `ws.mjs`, `ws.test.mjs`, `index.mjs` (+ `ws`, lockfile) | A WS client gets ticks only for its symbols (case-insensitive), none after unsubscribe; bad JSON or unknown symbol → error message, socket stays open; messages over 1 KB close only that socket. Root ESLint on `server/` reviewed: no change needed |
| 7 | Fonts + root | install 3 font packages; `src/app/_layout.tsx` | Fonts load behind the splash; SafeAreaProvider |
| 8 | Money utils | `src/utils/money.ts`, `money.test.ts` | `$1,234.56`, `+1.84%`, `−0.62%`, `$2.96T` tested |
| 9 | API layer | `src/services/config.ts`, `services/http.ts`, `features/stocks/types.ts`, `api.ts` | Base URL resolves to the LAN IP on the Android phone |
| 10 | Request hook | `src/hooks/useRequest.ts`, `useRequest.test.ts` | Loading / error / retry / abort tested |
| 11 | Tabs shell | install `@expo/vector-icons`; `(tabs)/_layout.tsx`, `(tabs)/index.tsx` (moved), `(tabs)/watchlist.tsx`, `FloatingTabBar.tsx` | Pill tabs work above the bottom inset (Android + iOS) |
| 12 | Header | `AppHeader.tsx`, `StatusBadge.tsx`, `SectionHeader.tsx`, `(tabs)/_layout.tsx` | Matches the screenshot with a static "Syncing" |
| 13 | Static list | `useStocks.ts`, `StockRowView.tsx`, `StockList.tsx`, `(tabs)/index.tsx` | 8 rows with REST prices |
| 14 | Star + change | `StarButton.tsx`, `PriceChange.tsx`, `StockRowView.tsx`, `StockRowView.test.tsx` | Component test passes; 44pt target |
| 15 | Message + button | `MessageState.tsx`, `PrimaryButton.tsx`, `MessageState.test.tsx` | Retry handler test passes |
| 16 | List states | `Skeleton.tsx`, `StockListSkeleton.tsx`, `(tabs)/index.tsx` | Loading and error + Retry match the screenshots |
| 17 | Watchlist store | install zustand + async-storage; `watchlistStore.ts`, `.test.ts`, `StockRow.tsx`, `StockList.tsx` | Stars toggle and persist after a reload |
| 18 | Watchlist screen | `useWatchlistStocks.ts`, `(tabs)/watchlist.tsx` | List and empty states match; "Browse Markets" switches tab |
| 19 | Socket client | `features/live/transport.ts`, `socketClient.ts`, `socketClient.test.ts` | Backoff, resubscribe, ref counts and the status rules tested |
| 20 | Price store + connection | `priceStore.ts`, `priceStore.test.ts`, `useLiveConnection.ts`, `src/app/_layout.tsx` | One connection; pauses in background |
| 21 | Live list | `useLiveSubscription.ts`, `useDisplayPrice.ts`, `StockRow.tsx`, `AppHeader.tsx` | Prices tick; Syncing → Live; stop server → Offline with prices kept; restart → Live |
| 22 | Detail route | `stock/[symbol].tsx`, `useStockDetail.ts`, `DetailHeader.tsx`, `src/app/_layout.tsx` | Row opens detail; star synced with the list |
| 23 | Live price header | `PriceHeader.tsx`, `[symbol].tsx` | Live price and "+$3.51 (+1.84%) Today" update |
| 24 | Chart math | install react-native-svg; `src/utils/chartPath.ts`, `chartPath.test.ts` | Edge cases tested (1 point, flat series) |
| 25 | Chart | `useStockHistory.ts`, `useStockHistory.test.ts`, `PriceChart.tsx`, `[symbol].tsx` | 1D chart matches; cache test passes |
| 26 | Periods + chart states | `PeriodSelector.tsx`, `ChartCard.tsx`, `[symbol].tsx` | 1D/1W/1M/1Y switch; going back is instant |
| 27 | Stats grid | `StatsGrid.tsx`, `[symbol].tsx` | Open / High / Low / Market Cap formatted |
| 28 | Price flash (cut first) | `PriceFlash.tsx`, `StockRowView.tsx` | ~600 ms gain/loss flash; no full-list re-render |
| 29 | README | `README.md` | How to run (app + server, phone on the same Wi-Fi), decisions, workflow, not done |
| 30 | Dark mode (only if time) | `src/theme/index.ts`, `src/app/_layout.tsx`, `FloatingTabBar.tsx` | Matches `stock-list-dark.png` |

Run `npm run check` and the code-reviewer agent on every step. Log key decisions (state, no Query, socket design, chart, cents, mock backend) with `log-decision` at the step where each is made.

## 9. Not done / next steps (README)
Subscribe only to visible rows; chart scrubbing and tooltip; live ticks appended to the 1D chart; a shared cache between screens (e.g. TanStack Query) if the app grows; search and sorting; pull-to-refresh; E2E tests (Maestro).

## 10. Open questions and risks
**Open questions:** none left blocking. Any token gap found during a step will be raised then.

**Risks:**
- Expo SDK 58 APIs: check the versioned docs before each Expo API (AGENTS.md).
- **Real Android phone:** phone and computer must be on the same Wi-Fi, the firewall must allow the server port, and Expo tunnel mode won't reach the server (use LAN mode). Cleartext HTTP/WS is fine in Expo Go but needs config for production.
- Without a global cache, Markets and Detail fetch separately. That's acceptable at this size and listed in next steps.
- `useRequest` must handle races (stale responses, unmount); covered by its tests.
- The `no-unused-styles` rule may miss themed style factories, so the reviewer has to check.
- Watchlist hydration: gate on `hasHydrated`.
- Time: 30 steps. Cut order: dark mode, then the price flash.
- Root ESLint (Expo config) also lints `server/`. It passes today, but it is reviewed in step 6, when `ws` and Node-specific code arrive.

