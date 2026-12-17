---
name: log-decision
description: Use when a choice has real alternatives and would be costly to change later (state management, socket design, chart library, mock backend, styling approach).
---
Filter first: only log it if a reviewer could ask "why not X?" and changing it later would take more than a few minutes. Colors, folder names and copy are not decisions.

1. Explain the decision to the human in three short parts:
   - What we decide.
   - Options considered (2–3).
   - Trade-off: what we lose with this choice.
2. Stop and wait. Do not write anything yet.
3. Ask the human to explain the "why" in their own words (any language).
4. If their explanation is right, write the entry in English in docs/decisions.md,
   using their reasoning. If it is not, answer their questions and try again.
5. Keep the file short: aim for 6–8 decisions in total.
