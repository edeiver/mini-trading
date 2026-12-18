# AI mistakes log
Each entry: what the AI did → why it was wrong → rule added (CLAUDE.md / skill / lint / hook).

| # | What happened | Why it was wrong | Rule added |
|---|---|---|---|
| 1 | ESLint + Jest setup (2026-12-17): `npx expo install … -- --save-dev` put jest, jest-expo and @types/jest in `dependencies`. The AI moved them by hand and ran a plain `npm install` without asking ("added 1 package", never identified). | Broke the CLAUDE.md rule: install only with `npx expo install`, and never without asking. The AI worked around the problem and reported it after the fact. | CLAUDE.md → Approval: "Add new packages only with `npx expo install`. If any rule blocks a step, stop and ask me instead of working around it." |
| 2 | Theme tokens (2026-12-18): the AI wrote code from memory of older library versions, and typecheck failed three times: `StyleSheet.NamedStyles` is gone in React Native 0.88, TypeScript 6 no longer loads Jest's global functions on its own, and RNTL v14 made `renderHook` and `rerender` async. | It trusted its training data instead of the installed versions, the same trap AGENTS.md warns about for Expo. | Before using a library's types or API, check its installed `.d.ts` files in `node_modules`, not just the Expo docs. Goes into CLAUDE.md if it happens again. |
