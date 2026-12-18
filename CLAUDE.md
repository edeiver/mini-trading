@AGENTS.md

# Mini Trading App — rules for Claude Code

## Project

Take-home: a small trading app, built end to end.

- Stock list: name and current price; prices update live over a socket.
- Stock detail: live price and a chart of historical performance by period (1D, 1W, 1M, 1Y).
- Watchlist: the user can star favourite stocks and see that reflected across the app.

Stack: Expo (Expo Router), React Native, TypeScript strict. Runs in Expo Go.
Mock backend in /server: Node (REST + WebSocket) with simulated prices that behave like the real thing.
Read docs/brief.md (the original brief) and docs/plan.md before any task.

## Scope — do not invent requirements

- Build only what the brief above asks for. No extra features (no search, auth, buy/sell orders, news, notifications, onboarding) unless I approve it first.
- If you think something is missing, propose it and wait. Do not build it.
- Ideas we skip go to a "Not done / next steps" list for the README, not into the code.
- If something is unclear, ask. Do not guess.
- Dark mode is the last step, only if time allows. The theme must support it from day one.

## Approval — nothing happens without me

- Plan first. Before writing or changing any code, propose a short plan and wait for my explicit approval.
- Never commit, merge, push or open a PR without my approval.
- Never install, remove or upgrade a package without asking. Add new packages only with `npx expo install`. If any rule blocks a step, stop and ask me instead of working around it.
- Only libraries that run in Expo Go (no custom native code).
- Never edit files outside the scope of the approved plan.
- Work on a feature branch per block of steps (e.g. feat/ci, feat/server, feat/stock-list), never directly on main. When a block is done, I open a PR and merge it after CI passes.

## Every task plan must include

1. Goal: one or two sentences.
2. Files: which files you will create or change, and why.
3. Acceptance criteria: as many as the task needs (usually 1 to 3), each one checkable.
4. Test cases: unit or component tests for the logic, plus the manual checks I must do on the simulator (iPhone SE and a large iPhone).
   Then stop and wait for my approval.

## Design — never invent values

- The source of truth for the UI is docs/design:
  - docs/design/screenshots: mobile screenshots. This is how each screen must look.
  - docs/design/stitch_mini_trading_mobile_app/mini_trading_design_system.md: the design tokens (colors, typography, spacing, radius, motion) for light and dark mode.
- The code.html files are web (HTML + Tailwind). They are a visual reference only: read values from them if needed, but never copy their code. No Tailwind, no NativeWind, no CSS. We use React Native StyleSheet.
- Ignore any reference to a `components/` folder in the design files: it does not exist.
- All colors, font sizes, font weights, spacing, radius and durations come from src/theme, built from the design tokens. Never invent a value.
- If a value you need is not in the design tokens, stop and ask me. Do not pick one yourself.
- Before building a screen, look at its screenshot.

## Structure and size (hard limits, enforced by ESLint and a hook)

- Screens < 120 lines, components < 80 lines, any file < 150 lines.
- One responsibility per component. Presentational components get data via props; no fetching inside them.
- Business logic lives in hooks or stores, not in JSX.
- No nested ternaries in JSX; extract a component instead.
- Reuse before creating: check src/components and src/features before adding a new component.
- Before adding a new component, use the `new-component` skill.

## Code

- TypeScript strict. No `any`, no `as` casts to silence errors.
- No color literals, no inline styles.
- Money and prices: format with the shared formatter; never do float math for display.
- Every list: FlatList with keyExtractor and memoized rows (React.memo). Callbacks passed to rows use useCallback.
- Every effect with a subscription or timer must clean up.
- Every async screen state: loading, error (with retry) and empty.
- If the socket drops after data loaded, keep the last prices and show an "Offline" status. The full error screen is only for a failed first load.
- Accessibility: touch targets >= 44pt, accessibilityLabel on icon buttons (e.g. the star).
- Respect safe areas (top and bottom), including the bottom tab bar.
- Before using a library's types, API or default config, check its installed .d.ts files or defaults in node_modules, including claims made in a plan. Don't rely on memory.
- Do not edit files with sed; use the edit tool. If a file is not in the approved plan, ask before touching it.

## Decisions

When a choice has real alternatives and is costly to change later, use the `log-decision` skill.
Never write to docs/decisions.md without my approval.

## Done means (use the `feature-done` skill)

All acceptance criteria met, lint + typecheck + tests pass, reviewed by the `code-reviewer` subagent, and visually checked by me on a small (iPhone SE) and a large device.

## When the AI makes a mistake

Log it in docs/ai-errors.md (what happened, why, new rule). If it repeats, add the rule here.
