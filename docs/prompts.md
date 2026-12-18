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
