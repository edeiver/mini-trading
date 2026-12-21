# Key prompts

Only prompts that changed the direction of the project. The setup notes referenced here were private and are not in the repo.

## 1. Set up ESLint and Jest (quality guardrails)

    Set up ESLint and Jest, following my private setup notes.

    Read first: CLAUDE.md, package.json and eslint.config.js.

    Scope:
    - ESLint: add the size and style rules. Adapt the file globs to the real folders of this project (src/app, src/...).
    - Check that eslint-plugin-react-native works with this project's ESLint version (flat config). If it doesn't, stop and tell me the options. Don't force it.
    - Jest: set it up for Expo (jest-expo preset). Jest fails when there are no tests yet: propose how to handle that.
    - Scripts in package.json: lint, typecheck, test and check.
    - Do not write any app code.

    Done when:
    - npm run check passes on the current code.
    - A temporary file with a color literal and an inline style makes npm run lint fail. Then delete it.
    - A temporary file over 150 lines makes npm run lint fail. Then delete it.

    Propose the plan first and wait for my approval.

Note: the point of the "Done when" is to see each rule fail, not only pass.

## 2. Implementation plan

    Goal: give me a plan to build the app described in CLAUDE.md, and save that plan in docs/plan.md.

    Read first: my private setup notes (the list of topics the plan must cover), docs/design, CLAUDE.md.

    Scope:
    - Do: a plan for this take-home. Challenge that plan like a senior mobile developer and tell me what changed. Once you challenge it, give me the final plan step by step. Do not add anything outside the brief. If we need a library, compare options (for example Redux vs others) and recommend one.
    - Don't: do not write any code. Once the plan is approved, save it in docs/plan.md.

    Rules:
    - When you choose a library, give at least one reason for that recommendation.
    - Each step touches at most 4 files, and the app must be running after each step.
    - Think like a senior mobile developer.

    Done when:
    - It has the list of screens.
    - It has the list of new libraries.
    - It has a list of components, each one with a single responsibility.
    - It covers the three features of the brief: stock list with live prices, stock detail with a chart by period, and watchlist.
    - Open questions and risks are listed at the end of the plan.

    Propose the plan first and wait for my approval.

### My review of the first plan (7 changes before approving)

1. No TanStack Query: plain fetch with small custom hooks, so I only use what I can defend. History cached per period.
2. CI moved from the end to step 2.
3. /server excluded from the root jest and tsconfig in the same step that creates it, so `npm run check` stays green.
4. Server in plain .mjs, so it runs on Node 20+ without flags for anyone who clones the repo.
5. @expo/vector-icons instead of expo-symbols, because I test on a real Android phone.
6. Price flash moved after the stats grid: core features first.
7. Open questions answered: sizes from the design files, ~600 ms flash, Syncing only on the first connection and Offline after a drop.

## 3. Server REST API (Express, three routes)

    Goal: create the API endpoints for GET stocks/, stocks/:symbol, /stocks/:symbol/history?period=

    Read first: CLAUDE.md, /server, plan.md step 5, docs/brief.md

    Scope:
    - Do: the 3 routes. Errors handled gracefully, with a clear error code and message; success responses clear and with the right status code; the list is an object wrapping an array. Give me your comments and how you will resolve it. If there is no start or index file, create or propose one.
    - Don't: no other API. Max 5 source files; package.json, package-lock.json, ci.yml, plan.md and decisions.md don't count.

    Rules:
    - Tests with node:test, on Node 20-22.
    - Use Express. Install it in server/ only after asking me. No other package (ws comes in step 6).
    - Use the log-decision skill for Express vs plain node:http. Stop and ask me for my reason before writing it.
    - Listen on 0.0.0.0. Add a start script. Date.now() only at the server edge, never inside history.mjs. No CORS, no WebSocket, no artificial delays.
    - server/ gets a package-lock.json: update the server CI job to use npm ci, and update plan.md.

    Done when:
    - A curl for each route returns 200 with the expected JSON; an unknown symbol returns 404 and a bad or missing period returns 400, both with a JSON error (code and message).
    - npm test in server/ and npm run check at the root pass.

    Propose the plan first and wait for my approval.

Note: the rules that stop the AI (ask before installing, ask for my reason before logging) are the point. The review then caught a malformed URL returning 500, which became a `BAD_REQUEST` 400 with a test.

## 4. Server WebSocket (`WS /ws`)

    Goal: create the WebSocket endpoint WS /ws with the ws library.

    Read first: CLAUDE.md, server/, step 6b in docs/plan.md, docs/brief.md

    Scope:
    - Do: create the ws endpoint. The client sends subscribe and unsubscribe messages with a list of symbols. The server sends one tick per second per symbol, only to the clients subscribed to that symbol. There is a single timer and it lives in ws.mjs. Date.now() comes from index.mjs.
    - Don't: implement any other endpoint. Do not change market.mjs or the REST routes.

    Rules:
    - Ask me before installing. Install only ws, in server/. After installing, run npm audit and tell me, but no audit fix.
    - Tick shape: { type: 'tick', symbol, priceCents, t }. Errors reply with { type: 'error', code, message }.
    - A bad JSON message or an unknown symbol must not close the socket or stop the server.
    - Send only when the socket is open. Detect dead sockets with ping/pong. Clear the timer when the server closes.
    - Tests use node:test with a real server on port 0 and a ws client.
    - Review root ESLint on server/ and change its config only if it complains.
    - Max 4 source files. Never auto mode.
    - Tell me in the plan how to try it by hand without installing anything extra.

    Done when: a ws client subscribed to AAPL receives about one tick per second for AAPL only, and none after unsubscribe. A bad JSON message or an unknown symbol gets an error message and does not close the socket. npm test in server/ and npm run check at the root pass.

    Propose the plan first and wait for my approval.

Note: I rejected the first plan with two review points. The socket must normalize symbols like REST does (`aapl` = `AAPL`), and `ws` needs a small `maxPayload` (1 KB) because it accepts huge messages by default. Both are in the code and tested.

## 5. Fonts and money utils (steps 7 and 8)

    Goal: implement fonts and money utils on the app.

    Read first: CLAUDE.md, docs/plan.md for step 7 and 8, and for the design src/theme/ and docs/design.

    Scope:
    - Do: load the fonts mentioned in theme, and the entry page must wait until the fonts are loaded. The money format should pass all tests, and show as a text. Also use regex for the format, and each format needs to be validated against 0. Read brief.md if you need more context. Because we are using @expo-google-fonts, check first compatibility and future bugs, like we can't find the font, and give a proposal for the fix. Also create a reusable way to use the font in the styles.
    - Don't: do not change other files that do not use these steps. Do not install anything for the money format. Don't use Intl.

    Rules:
    - Use expo hook for the font.
    - The format should be seen equals on android and ios.
    - Ask me first before install the fonts from @expo-google-fonts.
    - Check compatibility for expo go, for the fonts and the format.
    - One commit per step. Stop after each step for my approval. Max 4 files per step. Never auto mode. Run npm run check before each commit. If a font fails to load, fall back to the system font and do not stay blank.

    Done when: unit tests pass for these money examples: 19428 gives $194.28, 5 gives $0.05, 0 gives $0.00, 100000000 gives $1,000,000.00, and -250 gives -$2.50. The plan explains how I can see the three fonts in Expo Go with a temporary check that I don't commit. If a font fails to load, the app falls back to the system font and does not stay blank. npm run check passes.

    Propose the plan first and wait for my approval.

Note: I approved the plan with three changes. Invalid money input returns `--` instead of throwing, because a throw during render would crash the whole list. The change in % must be computed from price and previous close in one place, with a test (MSFT 42850 vs 42459 gives +0.92%). The Intl-vs-regex choice goes through `log-decision`, and the AI must ask for my reason first.

## 6. Tabs, header and stock list (steps 11, 12 and 13)

    Goal: build the tabs, the header and the stock list for the app.

    Read first: CLAUDE.md, docs/design, docs/design/screenshots, docs/plan.md steps 11, 12 and 13. For the UI, src/theme/. For the data, src/hooks/useRequest.ts and src/features/stocks/api.ts.

    Scope:
    - Do: step 11 is the tab structure with Expo Router, with two bottom tabs like the screenshot. Step 12 is the list header, following the design in docs/design/screenshots. Step 13 is the stock list: use FlatList with keyExtractor, rows wrapped in React.memo, each row showing name, symbol and price with formatPrice. The real data comes from the server: use fetchStocks with useRequest. All theme values, such as colors, come from src/theme. Do not invent any other color.
    - Don't: invent UI; follow docs/design exactly. Do not build the star (favorite), the % change, the loading, error and empty states, the socket or the stock detail screen. Those belong to later steps.

    Rules:
    - One commit per step. Stop after each step for my approval.
    - Max 4 files per step. Ask me before touching any file outside the plan.
    - Do not use auto mode. Do not install anything without asking me first.
    - While loading or on error, render an empty list without crashing. The real states come in a later step.
    - The list needs bottom padding so the tab bar never covers the last row. Mention in the plan how you handle safe areas.

    Done when:
    - With the server running (cd server && npm start), the list shows the 8 stocks from the server with name, symbol and price formatted by formatPrice (e.g. AAPL $194.28).
    - The tab bar shows the two tabs from the design, and switching between them works.
    - The header matches the design screenshot, using only values from src/theme.
    - On iPhone SE and on a large iPhone: the list scrolls, the last row is not covered by the tab bar, and nothing overlaps the notch or the home indicator.
    - On my Android phone in Expo Go: the three fonts render correctly and the list loads from the server.
    - npm run check passes.

    Propose the plan first and wait for my approval.

Note: the plan asked me three questions before I approved it. The logo needed `react-native-svg` earlier than planned, the 20pt tab icon had no token, and step 11 went over 4 files. I approved the install, a new `sizes.tabIcon`, and counting only source files. Things we learned:
- Read the installed types before writing. `expo-router` marks `Tabs` as deprecated (use `expo-router/js-tabs`), and `tabBar` is called as a plain function, not mounted as a component.
- A missing token is a question, not a guess. It gave us `sizes.tabIcon` and `sizes.border`, and left the Offline badge for step 21 because the design has no colors for it.
- The `code-reviewer` caught a real bug in step 13: `getItemLayout` offsets ignored the header, so we dropped it (8 rows gain nothing from it).
- Anything outside the plan gets asked first: `src/app/_layout.tsx` (`headerShown: false`) was changed with my approval and noted in the commit.

## 7. Star, StateMessage and list states (steps 14, 15 and 16)

    Goal: implement steps 14, 15 and 16: favorites star, the message component, and the list states.

    Read first: CLAUDE.md, docs/design, docs/design/screenshots, docs/plan.md steps 14 to 16 only, src/theme/ (including the theme file), src/utils/money.ts, src/hooks/useRequest.ts and the current list components.

    Scope:
    - Do (step 14): in the row component inside the FlatList, show the change of the day for each stock. Use changeBasisPoints and formatPercent. Green if it goes up, red if it goes down; the colors come from the theme. Add the star button, with an accessibility label that changes depending on whether the stock is already added or will be removed.
    - Do (step 15): a reusable StateMessage component with a title, a text and an optional button. The button is shown only if a retry function is passed; otherwise it is not shown.
    - Do (step 16): the list states. Loading: a skeleton with the skeletonPulse animation. Error: StateMessage with the retry button. Empty: StateMessage without a button. Everything aligned to the stock-list screenshot (.png) in docs/design/screenshots.
    - Don't: the watchlist store, the socket, the stock detail screen, or anything from later steps.

    Rules:
    - The star button must not hold its own state. The component receives the states it needs as props and does nothing yet; the real store comes in step 17.
    - All values come from the theme tokens. No loose colors.
    - One commit per step. Stop after each step for my approval.
    - Max 4 files per step. Ask me before touching any file outside the plan.
    - Do not use auto mode. Do not install anything without asking me first.

    Done when:
    - Tests cover the color and sign of the change, and the state of each screen.
    - Each state looks right in the simulator.
    - With the server turned off the error state shows, and Retry works when it is back on (already tested by hand).
    - npm run check passes.

    Propose the plan first and wait for my approval.

Note: I rejected the first plan and approved the second with five changes. Steps 14 and 16 keep five files (already approved). The skeleton tokens move to step 16, where they are used. `PrimaryButton` and `StarButton` take their minimum size from `sizes.touchTarget`, with no literal numbers. The error state passes `announce` to `StateMessage` (`aria-live` polite) and a test asserts it. The empty copy was approved as proposed. Before step 16 I also asked for one shared pulse (a single loop) instead of one loop per block, and a Retry test (error, then loading, then list). Things we learned:
- A missing value is a question. The skeleton pulse needs a low opacity of 0.5 (Tailwind's `animate-pulse`), and no token had it. I approved `opacity.skeletonPulseLow` in `tokens.ts`.
- Files in `src/app` are routes, so the Markets screen test lives in `src/features/stocks`.
- Check the installed code, not memory: React Native maps `aria-live` to the native live region, and the `code-reviewer` caught that the empty state needs a neutral icon circle, not the red error one (`watchlist-empty.png`).
- The `code-reviewer` found 35 separate `Animated.loop` calls in the first skeleton. One shared value for the whole list keeps the blocks in phase.
- Lint (`react-hooks/refs`) rejects `useRef(new Animated.Value(1)).current`; `useState(() => new Animated.Value(1))` passes.
- Prettier with no config rewrote the quotes to double. Run it with the project style or do not run it.
- Known gaps we are not fixing now, for the README: the shared page frame is repeated in the route file, the skeleton ignores reduced motion, and `useStocks` has no test.

## 8. Watchlist store and Watchlist screen (steps 17 and 18)

    Goal: implement steps 17 and 18: the watchlist store (the star starts working) and the Watchlist screen.

    Read first: CLAUDE.md, docs/plan.md steps 17 and 18 only, docs/decisions.md, docs/design/screenshots (watchlist and watchlist-empty), src/theme/, src/features/stocks/ (StockList, StockRowView, StarButton, useStocks, MarketsScreen test), src/components/StateMessage.tsx, src/app/(tabs)/.

    Step 17 - Watchlist store:
    - Create a watchlist store with the symbols the user starred, with toggle and "is starred" logic. Use Zustand and persist it with AsyncStorage so favorites survive an app restart. Propose the store shape in the plan.
    - Connect the star in the Markets list to the store. Each row must read its own starred state through a per-symbol selector, so toggling one star does not re-render the whole list. Keep the row stateless: it still receives isStarred and onToggleStar by props, and the list passes stable handlers.
    - Handle the moment before the persisted data is loaded, so favorites do not flash wrong.
    - Tests: toggle on and off, persistence round trip (mock AsyncStorage), and that a row only re-renders when its own symbol changes.
    - Use the log-decision skill for the Zustand choice. Stop and ask me for my reason in my own words before writing docs/decisions.md.

    Step 18 - Watchlist screen:
    - Replace the Watchlist placeholder with the list of starred stocks only, built from the existing stocks request and the store. Same row component and same list card as Markets.
    - States: loading (same skeleton), error (StateMessage with Retry), empty watchlist (StateMessage, neutral tone, copy from the watchlist-empty screenshot), and list. Plain if-returns.
    - Unstarring a stock from this screen removes it from the list.
    - Tests: one per state, plus that unstarring removes the row.

    Don't: no socket, no price store, no stock detail screen, no chart. Do not change the server.

    Rules:
    - Never install, remove or upgrade a package without asking me first. Add packages only with npx expo install, and tell me which ones you need in the plan.
    - Do not use sed. If a file is not in the plan, ask me before touching it.
    - All values come from theme tokens. No loose colors, no literal sizes.
    - Max 4 source files per step; if you need more, ask me in the plan.
    - One commit per step, git add on explicit paths, no Co-Authored-By line. Stop after each step for my approval. Never auto mode.
    - Run npm run check, then the code-reviewer subagent, before asking me to approve each step.

    Done when:
    - Starring in Markets adds the stock to Watchlist, and unstarring removes it, on both screens.
    - Favorites are still there after closing and reopening the app.
    - Watchlist shows the right state in loading, error (server off, Retry works), empty, and list.
    - No visible flash of wrong star states at startup.
    - npm run check passes.

    Propose the plan first and wait for my approval.

Note: I rejected the first plan once and approved the second with three changes. If reading AsyncStorage fails, `hydrated` must still become true with an empty list, with its own test. The tests were listed one by one per step. The two packages were approved, with `npx expo install --check` run afterwards (it said "Dependencies are up to date"). The branch was `feat/app-favorites`, not `feat/watchlist` as the prompt said, so I asked and stayed on it. Things we learned:
- A per-symbol selector (`state.starred[symbol]` returns a boolean) plus `memo` is what keeps a toggle from re-rendering the other rows. A test with a render counter on a mocked `StockRowView` proves it. The row stays stateless, and a small `StockRow` container reads the store, because hooks cannot run inside `renderItem`.
- The hydration gate: AsyncStorage is async, so the first frame would show every star empty. Both screens show the skeleton until `hydrated` is true. The installed zustand 5.1.0 calls the rehydrate callback on a failed read too (`callback(undefined, error)`), so one `onRehydrateStorage` covers both cases and the skeleton can never get stuck. I read `node_modules` to confirm it, not memory.
- Resetting a persisted store with `setState` also writes the reset to storage, so the round-trip test put the saved JSON back before rehydrating. The test was wrong, not the store.
- A choice between a design button and the file limit: the empty screenshot has a "Browse Markets" button, but `StateMessage` hardcodes "Retry", so the button needed a sixth file and navigation. I asked, and the answer was no button (5 files). It is logged in decisions.md and goes to the README list.
- The `code-reviewer` found no blockers in either step. Left for later: the loading and error branches are repeated in both screens and `withBottomSpace` exists in two files; the test mock types `status` as `string`; the hydration gate is repeated per screen (the stock detail will need it too).

## 9. Socket client, live price store and live Markets list (steps 19, 20 and 21)

    Goal: implement steps 19, 20 and 21: the socket client, the live price store with the connection, and the live prices in the Markets list.

    Read first: CLAUDE.md, docs/plan.md steps 19 to 21 only, docs/decisions.md, docs/brief.md, the WS contract in docs/plan.md and server/src/ws.mjs (message shapes, errors, 1 KB limit), src/services/http.ts (how the base URL is built), src/features/stocks/ (StockList, StockRow, useStocks), src/features/watchlist/watchlistStore.ts (as a reference for store style), src/components/StatusBadge.tsx and AppHeader.tsx, src/theme/.

    Scope:
    - Do (step 19, socket client): a single WebSocket client for the whole app, with counted subscriptions per symbol (the socket subscribes on the first user of a symbol and unsubscribes on the last). Ticks arrive in batches. Reconnect with exponential backoff and jitter. Close the socket when the app goes to the background (AppState) and reopen it on return. The WS URL comes from the same host logic as the REST base URL; no fallback address. Plain WebSocket from React Native, no new package.
    - Do (step 20, price store and connection): a store with the live price per symbol, and the connection state: syncing on the first connection only, live when connected, offline after a drop. On offline keep the last prices. Components read one symbol through a per-symbol selector.
    - Do (step 21, live list): Markets rows show the live price and the day change from the store, falling back to the REST price until the first tick. Visible rows subscribe and unsubscribe through the counted subscriptions. The header badge shows the real connection state.
    - Don't: the stock detail screen, the chart, the price flash animation, dark mode, any change to the server.

    Rules:
    - Never install, remove or upgrade a package without asking me first.
    - Use the log-decision skill for the choice of one single socket with counted subscriptions. Stop and ask me for my reason in my own words before writing it.
    - Check the installed React Native WebSocket types and the AppState docs in node_modules before using them; do not rely on memory.
    - Timers and listeners must be cleaned up on unmount and on close. No state updates after unmount.
    - If the offline badge needs colors that are not in the design or the theme, ask me; do not invent them.
    - All values come from theme tokens. No loose colors, no literal sizes, no sed.
    - Max 4 source files per step. Ask me before touching any file outside the plan.
    - One commit per step, git add on explicit paths, no Co-Authored-By line. Stop after each step for my approval. Never auto mode.
    - Run npm run check, then the code-reviewer subagent, before asking me to approve each step.

    Done when:
    - With the server running, Markets prices change about once a second and the day change follows them.
    - The header badge shows syncing at first, live after connecting, and offline when I stop the server; prices stay on screen while offline.
    - When the server comes back, the app reconnects by itself and the badge returns to live.
    - Sending the app to the background closes the socket, and returning reopens it.
    - Tests cover: counted subscriptions, batching, backoff schedule, the connection states, and that a row only re-renders when its own symbol changes.
    - npm run check passes.

    Propose the plan first and wait for my approval.

Note: I rejected the first plan once and approved the second with changes. The flush window of 100 ms was approved. The offline badge needed no question: the design (`stock_list_error`) already uses the `error` tokens and the theme has them. Things we learned:
- **A plan review caught a badge stuck on "Syncing".** The first plan only left `syncing` on the first successful open, so with the server down at launch the badge would say "Syncing" forever. I changed the rule: `syncing` only while an attempt is in flight, and a failed attempt goes to `offline` right away. After the code review I also wanted `disconnect()` (background) to go back to `syncing` and not stay on a stale `live`. Both are written in a comment in `socketClient.ts` and covered by tests (server down at launch, background → syncing, resume → live, resume with the server down → offline).
- **Rows subscribe with an effect, not with viewability.** Each row subscribes in a `useEffect` on mount and unsubscribes on unmount. The counted subscriptions let Markets and Watchlist show the same symbol, and FlatList already unmounts rows that scroll away, so `onViewableItemsChanged` would only add a second mechanism.
- **The size limits shaped the design.** `createSocketClient` went over the 80-line function limit twice, so the tick batcher, the symbol counter, the listeners and the subscribe messages moved to `messages.ts`. That made a fourth source file in step 19 (the limit), so nothing else could be added there.
- **The disk filled up in the middle of step 19.** Commands could not start and the first review could not run anything. I stopped, told the user, and did not delete anything. After the space was freed, the review was run again.
- **Per-symbol selectors again.** `usePrice(symbol)` reads `state.prices[symbol]` (a number), so a tick for another symbol does not re-render the row. A render counter on a mocked `StockRowView` proves it, as in step 17.
- The `code-reviewer` found no blockers. It asked for a test of `AppHeader` (so nobody hardcodes the status again) and I added it.

## 10. Stock detail, live price, chart and periods (steps 22 to 26)

    Goal: implement steps 22 to 26: the stock detail screen with the live price, and the historical chart with period selector.

    Read first: CLAUDE.md, docs/plan.md steps 22 to 26 only, docs/decisions.md, docs/brief.md, docs/design/screenshots (stock detail screens and chart states), the history endpoint contract in docs/plan.md and server/src/http.ts or server/src/http.mjs (periods 1D, 1W, 1M, 1Y, points shape), src/features/stocks/ (api.ts, StockRow, StockList), src/features/live/ (useDisplayPrice, priceStore), src/hooks/useRequest.ts, src/components/ (StateMessage, StatePage, Skeleton, StarButton), src/utils/money.ts, src/theme/.

    Current branch is feat/app-detail, created from an updated main.

    Scope:
    - Step 22: detail route (Expo Router, dynamic by symbol). Tapping a row in Markets or Watchlist opens it. Header with back, the symbol and name, and the same star as the list (reads the watchlist store). States: loading, error with Retry, not found. Data from fetchStockDetail through useRequest.
    - Step 23: live price header on the detail screen: big live price and the day change, using the same live subscription and fallback to the REST price as the list rows. The connection badge is the same as elsewhere.
    - Step 24: chart math as pure, tested functions: map history points (t, priceCents) to SVG coordinates and build the line path for a given width and height. Handle empty, one point, and flat series without dividing by zero. Prices stay in integer cents.
    - Step 25: chart component with react-native-svg (already installed), no chart library. Line and a light area, color from the theme (up or down by period change). Size from the layout, not fixed numbers.
    - Step 26: period selector (1D, 1W, 1M, 1Y) with accessible state, fetchStockHistory through useRequest with AbortSignal, and chart states: loading, error with Retry, empty. Changing period must not show stale data from the previous period.
    - Don't: the stats grid, the price flash animation, dark mode, any server change, any new package.

    Rules:
    - Never install, remove or upgrade a package without asking me first.
    - Use log-decision once, for "SVG chart with react-native-svg instead of a chart library". Stop and ask me for my reason in my own words before writing it.
    - Check installed expo-router and react-native-svg types in node_modules before using them; do not rely on memory.
    - Edit only with the Edit tool. No sed, no node scripts.
    - All values come from theme tokens. No loose colors, no literal sizes. If a token or color is missing in the design, ask me.
    - Max 4 source files per step. Ask me before touching any file outside the plan.
    - Timers, listeners and requests are cleaned up on unmount. No state updates after unmount.
    - One commit per step, git add on explicit paths, no Co-Authored-By line. Stop after each step for my approval. Never auto mode.
    - Run npm run check, then the code-reviewer subagent, before asking me to approve each step.

    Done when:
    - Tapping a stock opens its detail; back returns to the list.
    - The big price updates live about once a second, with the day change; star works and matches the list.
    - The chart shows the selected period; switching periods updates it, with loading and error states and no stale data.
    - Works in iPhone SE and a large iPhone; no overlap with safe areas.
    - Tests cover: chart math (empty, one point, flat series, normal), period switching without stale data, detail states.
    - npm run check passes.

    Propose the plan first and wait for my approval.

Note: the plan was approved once, after four questions I asked before writing it. The prompt was already scoped to fit the time (no stats grid, no flash, no dark mode, no server change), and the questions cut it further. Things we learned:

- **A plan scoped to fit the time.** The prompt listed what not to build, and the plan added to that. The per-period history cache that `docs/plan.md` listed for step 25 was dropped after I asked: the brief only needs "no stale data", and `useRequest` already gives that. The cache goes to the README "Not done / next steps". The same questions settled the 4-file limit for step 22 (wrap the row in `StockRow`, so `StockRowView` stays untouched), the chart tokens (read from `code.html` and added to `tokens.ts`, as `opacity` already is) and `formatSignedPrice` in `money.ts`. Asking before the plan was cheaper than finding a missing token in the middle of a step.
- **Tests for stale responses when switching periods.** `StockDetailPeriods.test.tsx` runs the real `useStockHistory` against a server that the test controls by hand (one pending promise per request). It checks that after 1D → 1W the screen shows loading and never the 1D points, that the old request is aborted, that a late 1D answer is ignored, that Retry asks again for the current period only, and that an empty period shows the empty state. The reason it works is in `useRequest`: it drops the old result during render when the inputs change, and ignores any answer whose request was aborted.
- **The reviewer caught a real bug in step 22.** An empty route param made `useStockDetail('')` request `/stocks/`, which is the list route, and treat the answer as a stock. It now answers "not found" without a request, with a test.
- **The row is one element for a screen reader.** Making the row pressable hides the star inside it from VoiceOver, so the star became a custom accessibility action ("Add to watchlist" / "Remove from watchlist") with a test.
- **Check the installed test library too.** The first chart tests used `UNSAFE_getAllByType`, which Testing Library 14 does not have. The native SVG nodes (`RNSVGPath`, `RNSVGCircle`) are found by walking `toJSON()`, and colors are compared with `processColor`.
- **`log-decision` worked as written.** I explained the decision, you gave the reason in your own words, I wrote the English text, showed it, and saved it in the commit of step 26.
- **Known limit:** the detail screen has no scroll. The stats grid (step 27) may need a `ScrollView` on iPhone SE.
