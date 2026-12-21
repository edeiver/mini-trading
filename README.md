# Mini Trading

A small trading app (Expo, React Native, TypeScript) with a mock Node backend that serves REST and live prices over a WebSocket. Take-home for Sarwa. The brief is in [docs/brief.md](docs/brief.md) and the build plan in [docs/plan.md](docs/plan.md).

## 1. Not done and not tested

Read this first. These are the gaps, not hidden in the code.

**Not built**

- Stats grid on the detail screen (the design has one).
- Price flash animation when a price changes.
- Dark mode. The theme tokens for dark exist, but `useTheme` always returns the light theme, so the app is forced to light.
- History cache. Each time the detail screen or a period changes, the history is fetched again.
- Chart scrubbing (touch and drag to read a price).
- Live ticks on the chart. The chart shows the history the server returned, and the live price is shown in the header only.
- "Browse Markets" button on the empty Watchlist (see [decisions](docs/decisions.md)). The empty state has the icon, title and text only.
- Scrolling on the detail screen. The content is not in a scroll view, so a very small screen or a large font size may cut it.

**Not confirmed or not tested**

- Corner radii of the period selector were not confirmed against the design.
- Android was not tested on a device.
- `FloatingTabBar` and `useTabBarSpace` have no direct tests.
- The real WebSocket transport (`createWebSocketTransport`) has no direct test. The socket client is tested with a fake transport.
- Request bodies are validated by TypeScript types only. There is no runtime check of what the server sends.

**Known limits**

- If the server address is missing (`hostUri` empty), the socket retries without logging the cause and shows Offline.
- In development, React StrictMode may send a redundant `subscribe` / `unsubscribe`.
- `accessibilityLiveRegion` on the connection badge only announces on Android.
- The offline badge reads "Market feed disconnected" (the label from the design). It does not contain the word "Offline".
- `PrimaryButton` sets `accessibilityLabel` by hand to work around the icon glyph leaking into the accessible name.
- The loading and error branches are duplicated between Markets and Watchlist.
- There is no request timeout on REST calls.
- The phone and the computer must be on the same Wi-Fi. Expo tunnel mode cannot reach the server on port 3000.
- Mock data: live prices are a random walk inside a 5% band around the previous close. History is seeded and deterministic, and it does not follow the live price.

**Tooling**

- `npm audit` reports 25 moderate vulnerabilities, all in the dependency tree of Expo, Jest and `react-native-svg` (23 of them also without dev dependencies). I did not run `npm audit fix` on purpose, because it can change versions Expo pins. The server reports 0.
- `npm run lint` passes with 1 warning (an unused import in `src/features/stocks/StockDetailPeriods.test.tsx`).
- ESLint is on version 9. A warning about an unsupported ESLint version may appear with some `eslint-config-expo` releases. I did not see it in the last run.
- Prettier has no config in the repo. Only `.vscode/settings.json` runs fix-on-save with ESLint.
- The file-size hook does not catch files created from the shell (it only runs after the Edit, Write and MultiEdit tools).

## 2. Quick start

Requirements: Node 22 (see `.nvmrc`; the server also runs on Node 20), npm, and Expo Go on a phone or an iOS/Android simulator.

```bash
nvm use                 # Node 22 from .nvmrc (or any Node 22)
npm install             # app dependencies
cd server && npm install && cd ..   # server dependencies
```

Terminal 1, the mock server (port 3000, or set `PORT`):

```bash
cd server && npm start
```

Terminal 2, the app:

```bash
npx expo start
```

Open the app in Expo Go (scan the QR code) or press `i` for the iOS simulator or `a` for the Android emulator.

The app does not have a server address in its config. It takes the host from Expo (`Constants.expoConfig.hostUri`, the address of your computer on the network) and uses port 3000 for REST (`http://<host>:3000`) and the WebSocket (`ws://<host>:3000/ws`). So the phone must be on the same Wi-Fi as the computer, and the firewall must allow port 3000.

Checks:

```bash
npm run check           # lint + typecheck + jest (app)
cd server && npm test   # node:test (server)
```

## 3. What the app does

- **Markets:** list of 8 stocks with name and price. Prices update live. A badge shows Live, Syncing or Offline. If the socket drops after data has loaded, the last prices stay on screen and the badge shows Offline.
- **Stock detail:** live price, change, and a chart of the history with a period selector (1D, 1W, 1M, 1Y). Loading, error with retry and not-found states.
- **Watchlist:** star a stock from the list or the detail screen. The star shows on every screen, and the favorites are saved on the device (AsyncStorage) and survive a restart.

## 4. Key decisions

Full reasoning, options and trade-offs are in [docs/decisions.md](docs/decisions.md).

- **Styling:** `StyleSheet` with typed theme tokens, no NativeWind. Dark mode is a theme switch.
- **Mock history:** seeded and deterministic per symbol and period, so a chart does not change on reload.
- **Mock server:** Express 5 for REST and `ws` for the socket, in `/server`, plain `.mjs`.
- **Money:** integer cents and a hand-made formatter, no `Intl`, so the text is identical on iOS and Android.
- **Data fetching:** native `fetch` and a small `useRequest` hook, no TanStack Query. The trade-off is no cache.
- **Client state:** Zustand for the watchlist (persisted) and the live prices.
- **Live prices:** one WebSocket for the whole app, with a count of users per symbol.
- **Chart:** `react-native-svg` and our own tested math, no chart library.

## 5. Mock backend

Code in [server/src](server/src). Start with `cd server && npm start`. It listens on `0.0.0.0:3000`.

**REST** (errors are `{ "error": { "code", "message" } }`)

| Route | Answer |
| --- | --- |
| `GET /stocks` | `{ stocks: [{ symbol, name, exchange, priceCents, prevCloseCents }] }` |
| `GET /stocks/:symbol` | The stock with live price, high and low. Symbol is case-insensitive. |
| `GET /stocks/:symbol/history?period=1D\|1W\|1M\|1Y` | `{ symbol, period, points }` |

Error codes: `STOCK_NOT_FOUND` (404), `ROUTE_NOT_FOUND` (404), `INVALID_PERIOD` (400), `BAD_REQUEST` (400), `INTERNAL_ERROR` (500).

**WebSocket** `ws://<host>:3000/ws`

- Client to server: `{ "type": "subscribe" | "unsubscribe", "symbols": ["AAPL"] }`. Symbols are case-insensitive.
- Server to client: `{ "type": "tick", "symbol", "priceCents", "t" }`, one per second for each subscribed symbol. Prices are integer cents.
- Errors: `{ "type": "error", "code", "message" }` with `BAD_JSON`, `BAD_MESSAGE` or `UNKNOWN_SYMBOL`. The connection stays open.
- Limits: a message larger than 1024 bytes closes the socket (code 1009). The server pings every 30 s and drops clients that do not answer.
- The client reconnects with exponential backoff (1 s to 30 s, with jitter) and subscribes again. It closes the socket when the app goes to the background.

## 6. AI setup

The UI design and every decision are mine. I used Claude Code under written rules, and the setup is committed so you can see how I worked:

- [CLAUDE.md](CLAUDE.md) and [AGENTS.md](AGENTS.md): scope (no features outside the brief), approval (plan first, no commit or install without asking), design (values only from the theme tokens), size limits (screens under 120 lines, components under 80, files under 150) and code rules.
- `.claude/settings.json`: a PostToolUse hook that runs `scripts/check-file-size.mjs` after every edit and rejects a `.ts` or `.tsx` file (not tests) over 150 non-empty lines.
- `.claude/agents/code-reviewer.md`: a subagent that reviews the git diff before each commit.
- `.claude/skills/`: `new-component` (before creating a component), `log-decision` (for choices that are costly to change) and `feature-done` (check, review, visual check, commit).
- Workflow: plan mode first, my approval, then one small step and one commit at a time (each step touches at most 4 files and leaves the app running).
- [docs/prompts.md](docs/prompts.md): the prompts that changed the direction of the project, with my review of the first plan.
- [docs/ai-errors.md](docs/ai-errors.md): 11 mistakes the AI made, why they were wrong and the rule added.

Review: `npm run check` and the `code-reviewer` subagent on every step, then my own visual check on a small iPhone (SE) and a large one before each commit.

## 7. Testing and CI

- **App (Jest, jest-expo, Testing Library):** 26 suites, 228 tests. They cover the money formatter, the chart math, the request hook, the REST client, the price store, the socket client (with a fake transport) and the live connection hook, the watchlist store, and the main components and screens (Markets, Detail, Watchlist) including loading, error and empty states.
- **Server (`node --test`):** 51 tests for history, market, REST routes and the WebSocket protocol.
- **CI** ([.github/workflows/ci.yml](.github/workflows/ci.yml)), on every push to `main` and every pull request to `main`, with three checks:
  1. `app`: `npm run check` on Node 22.
  2. `server (node 20)`: `npm test` in `/server`.
  3. `server (node 22)`: `npm test` in `/server`.

## 8. Next steps

Ordered by value:

1. Stats grid on the detail screen, and scrolling on that screen.
2. Dark mode: switch `useTheme` to follow the system and check every screen against the dark screenshots.
3. Cache the history per symbol and period, and share it between screens.
4. Live ticks appended to the 1D chart, and chart scrubbing.
5. Price flash on change.
6. "Browse Markets" button on the empty Watchlist.
7. Direct tests for `FloatingTabBar`, `useTabBarSpace` and the real WebSocket transport. Log why the socket cannot find the server.
8. A request timeout, and runtime validation of server responses.
9. Pull-to-refresh, subscribing only to visible rows, and end-to-end tests (Maestro).
10. A PreToolUse hook that blocks file edits made from the shell (`sed -i`, `cat >`, `tee`, `node -e`, `python -c`). AI errors #5, #8, #9 and #10 show that a written rule is not enough: the AI repeated the mistake each time, and only a hook can stop it.
