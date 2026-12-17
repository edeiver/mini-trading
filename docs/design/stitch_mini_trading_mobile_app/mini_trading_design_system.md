---
name: "Mini Trading Design System"
description: "Calm, trustworthy, hairline-ledger design system for Mini Trading, a US stocks mobile investing app built for iPhone and iPhone SE."
---

## Overview

Mini Trading is a calm, editorial-grade mobile investing app for tracking US equities. The interface avoids flashy neon tickers and cluttered trading terminals in favor of crisp typographic hierarchy, aligned tabular numerals, and generous touch targets that work comfortably on a 375px iPhone SE.

The aesthetic combines a crisp cool-slate neutral canvas (`#F6F8FC`) in light mode—and deep slate-charcoal (`#11131B`) in dark mode—with a single vivid Electric Cobalt brand color (`#1D4ED8`), paired with unambiguous semantic green and red reserved strictly for price movements.

## Colors

A disciplined palette keeps attention on market data: one vivid, modern Electric Cobalt brand color for primary actions and active navigation, cool slate-tinted neutral surfaces for content, and semantic green/red exclusively for gains and losses.

- **Brand Primary:** Electric Cobalt (`#1D4ED8` in light mode, `#B7C4FF` in dark mode) signals active tabs, selected period chips, and primary recovery actions with crisp modern contrast.
- **Neutrals & Surfaces:** Cool slate-white (`#F6F8FC`) and crisp white (`#FFFFFF`) in light mode; deep slate-charcoal (`#11131B`) and elevated slate (`#1A1B23`) in dark mode—never pure `#000000`.
- **Market Semantics:** Emerald green (`gain`) and crimson red (`loss`) are reserved exclusively for daily price changes, trend badges, and chart strokes.

```yaml
colors:
  light:
    primary: "#1D4ED8"
    on-primary: "#FFFFFF"
    primary-container: "#CAD3FF"
    on-primary-container: "#002682"
    secondary: "#4D5566"
    on-secondary: "#FFFFFF"
    secondary-container: "#E8ECF4"
    on-secondary-container: "#141824"
    gain: "#0F7B45"
    on-gain: "#FFFFFF"
    gain-container: "#E6F4EC"
    on-gain-container: "#084C2A"
    loss: "#C81E1E"
    on-loss: "#FFFFFF"
    loss-container: "#FDECEC"
    on-loss-container: "#7F1D1D"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F6F8FC"
    on-background: "#141824"
    surface: "#F6F8FC"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#EFF2F8"
    surface-container: "#E8ECF4"
    surface-container-high: "#E0E5F0"
    on-surface: "#141824"
    on-surface-variant: "#4D5566"
    outline: "#767E91"
    outline-variant: "#DCE1EC"
    inverse-surface: "#1E2230"
    inverse-on-surface: "#F0F3FA"
  dark:
    primary: "#B7C4FF"
    on-primary: "#002682"
    primary-container: "#1D4ED8"
    on-primary-container: "#CAD3FF"
    secondary: "#A8B0C4"
    on-secondary: "#141824"
    secondary-container: "#282C38"
    on-secondary-container: "#E2E4EE"
    gain: "#34D399"
    on-gain: "#022C22"
    gain-container: "#064E3B"
    on-gain-container: "#A7F3D0"
    loss: "#F87171"
    on-loss: "#450A0A"
    loss-container: "#7F1D1D"
    on-loss-container: "#FECACA"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#11131B"
    on-background: "#E2E4EE"
    surface: "#11131B"
    surface-container-lowest: "#0C0E16"
    surface-container-low: "#1A1B23"
    surface-container: "#1E1F27"
    surface-container-high: "#282932"
    on-surface: "#E2E4EE"
    on-surface-variant: "#A8B0C4"
    outline: "#74798A"
    outline-variant: "#2A2D3B"
    inverse-surface: "#E2E4EE"
    inverse-on-surface: "#141824"
```

## Typography

A calm editorial-technical pairing ensures high legibility on compact mobile viewports: **DM Sans** for screen titles and big live prices, **IBM Plex Sans** for company names and UI copy, and **IBM Plex Mono** for stock tickers and aligned tabular numerals.

```yaml
typography:
  display-lg:
    fontFamily: "DM Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "DM Sans"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "DM Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "DM Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "IBM Plex Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "IBM Plex Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "IBM Plex Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "IBM Plex Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "IBM Plex Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "IBM Plex Sans"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "IBM Plex Mono"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "IBM Plex Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
```

## Layout & Spacing

Built for iPhone and tested down to **375px (iPhone SE)** with a compact 12px horizontal page margin so 7+ stock rows fit comfortably above the fold without horizontal cramping. Every interactive row, star button, period selector, and navigation tab maintains a minimum **44px × 44px** touch target.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 12px
```

## Elevation & Depth

**Hairline Ledger** strategy: surfaces remain flat and calm, separated by 1px low-contrast hairline dividers (`outline-variant`) rather than heavy drop shadows. Only the floating bottom pill navigation uses a subtle ambient shadow to lift above scrolled list content.

## Shapes

Structured, restrained corners: 12px radius on cards and grouped containers, 8px radius on period selector chips and status badges, and full-pill (`9999px`) for the floating bottom navigation switcher and primary action buttons.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, quiet, and functional. Star toggles and period chip selections respond immediately in 120ms, while skeleton shimmer pulses gently to indicate loading without distracting the user.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Calm, direct, and factual. Say "No favourites yet" and "Tap the star on any stock to follow it here" rather than "Oops! Your watchlist is empty!".
- **Capitalisation:** Sentence case for headings, buttons, and empty-state hints; uppercase for US stock tickers (`AAPL`, `MSFT`, `NVDA`) and period chips (`1D`, `1W`, `1M`, `1Y`).
- **Numbers & alignment:** All prices and percentage changes use `tabular-nums` and right-aligned columns (`$194.28`, `+1.84%`, `−0.62%`) so digits never jitter or misalign.
- **Error & loading copy:** Error states state what happened plainly ("Unable to load live prices") with a clear verb-first recovery action ("Retry").

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
- **Skeleton** → `@components/skeleton.html` — `skeleton-text`, `skeleton-card`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
