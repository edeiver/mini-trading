import type { ViewStyle } from 'react-native';

// Source: mini_trading_design_system.md (spacing, rounded, motion), unless a comment says otherwise.

export const spacing = {
  gutterXs: 4,
  gutterSm: 8,
  gutterMd: 12,
  gutterLg: 16,
  gutterXl: 24,
  section: 32,
  pageMargin: 12,
} as const;

export const radius = {
  sm: 6,
  default: 8,
  md: 12,
  lg: 16,
  full: 9999,
} as const;

// Cubic-bezier control points [x1, y1, x2, y2]; spread into Easing.bezier(...easing).
export type Bezier = readonly [number, number, number, number];

export const motion = {
  stateChange: { duration: 120, delay: 0, easing: [0, 0, 0.58, 1] }, // CSS `ease-out`
  surfaceEnter: { duration: 220, delay: 0, easing: [0.2, 0, 0, 1] },
  surfaceExit: { duration: 150, delay: 0, easing: [0.3, 0, 1, 1] },
  // Not in the design file: these two values were approved by the project owner.
  priceFlash: { duration: 600 },
  skeletonPulse: { duration: 1200 },
} as const satisfies Record<string, { duration: number; delay?: number; easing?: Bezier }>;

// Fixed sizes read from the code.html references.
export const sizes = {
  touchTarget: 44, // star / icon buttons: `w-11 h-11`
  rowMinHeight: 60, // stock row: `min-h-[60px]`
  chartHeight: 176, // detail chart: `h-44`
  logo: 24, // header logo svg: width/height 24
  headerIcon: 22, // back and star icons (header and rows): `text-[22px]`
  tabIcon: 20, // tab bar icons: `text-[20px]`
  messageIconCircle: 56, // state message icon circle: `w-14 h-14`
  messageIcon: 28, // icon inside the circle: `text-[28px]`
  buttonIcon: 18, // icon inside the Retry button: `text-[18px]`
  skeletonAvatar: 24, // skeleton star circle: `w-6 h-6`
  skeletonBarLg: 16, // skeleton symbol and price bars: `h-4`
  skeletonBarSm: 12, // skeleton name and change bars: `h-3`
  border: 1, // hairline borders and dividers: Tailwind `border`
} as const;

// Not in the design file: Tailwind's default `animate-pulse` (used by the skeleton in code.html) fades to 0.5.
// Approved by the project owner. Imported from this file, not from theme/index.
export const opacity = {
  skeletonPulseLow: 0.5,
} as const;

// Detail chart, read from stock_detail/code.html (the `price-chart` svg). Not in the design file.
// Imported from this file, not from theme/index.
export const chart = {
  strokeWidth: 2.5, // line: `stroke-width="2.5"`
  dotRadius: 4, // end dot: `r="4"`
  areaOpacity: 0.08, // light fill under the line: `fill-opacity="0.08"`
  gridDash: [3, 3], // dashed gridlines: `stroke-dasharray="3 3"`
  gridFractions: [0.2, 0.5, 0.8], // gridlines at y 28, 70 and 112 of the 140 high viewBox
} as const;

// Floating pill tab bar only (`shadow-md` in code.html, Tailwind's default value).
export const shadow = {
  floating: '0px 4px 6px -1px rgba(0, 0, 0, 0.1), 0px 2px 4px -2px rgba(0, 0, 0, 0.1)',
} as const satisfies Record<string, NonNullable<ViewStyle['boxShadow']>>;
