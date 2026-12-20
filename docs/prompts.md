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
