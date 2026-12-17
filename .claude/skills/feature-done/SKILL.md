---
name: feature-done
description: Use when a feature or step is finished, before committing.
---
1. Run `npm run check` (lint, typecheck, tests). Fix everything.
2. Run the code-reviewer subagent and fix "Fix before commit" items.
3. List what the human must check visually on an iPhone SE simulator and a large one:
   loading, error, empty, long names, 4-digit prices, many items, live updates, safe areas.
4. Wait for the human to confirm the visual check (they may paste screenshots).
5. Propose a conventional commit message (feat:, fix:, refactor:, test:, docs:).
6. If this step started with an important prompt, save it in docs/prompts.md.
7. If the AI made a mistake in this step, add it to docs/ai-errors.md.
