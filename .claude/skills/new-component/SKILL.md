---
name: new-component
description: Use before creating any new React Native component or screen.
---
1. Search src/components and src/features for something reusable. Reuse or extend before creating.
2. If it is a screen, look at its screenshot in docs/design first.
3. State the component's single responsibility in one sentence. If you need "and", split it.
4. Decide: presentational (props only) or container (connects hooks/stores). Never both.
5. Define the props type first. No any.
6. Styles: StyleSheet in the same file, values from src/theme only.
7. Size: component < 80 lines. If it grows, extract subcomponents.
8. Add accessibility: labels for icon buttons, touch targets >= 44pt.
