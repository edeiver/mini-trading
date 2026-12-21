// Chart math: history points to drawing coordinates and SVG path strings. Pure, no React.
// Prices stay in integer cents until the last step; only the drawing coordinates are fractions.
// Points are expected in time order (the server sends them that way).

export type SeriesPoint = { t: number; priceCents: number };
export type ChartPoint = { x: number; y: number };

const isFinitePoint = ({ t, priceCents }: SeriesPoint): boolean =>
  Number.isFinite(t) && Number.isFinite(priceCents);

// Two decimals are enough for a screen; it also keeps the path strings short and stable.
const round = (value: number): number => Math.round(value * 100) / 100;
const format = ({ x, y }: ChartPoint): string => `${round(x)} ${round(y)}`;

/**
 * Maps points into a `width` x `height` box: time left to right, price bottom to top
 * (SVG's y grows downward, so the highest price gets y = 0).
 * - Empty: no points. One point: centered. Flat series: a horizontal line at mid height.
 * - Points that share one time (no time span) are spread evenly by position instead.
 * - Points with a non-finite time or price are skipped. A non-finite width or height gives no points.
 */
export function toChartPoints(points: SeriesPoint[], width: number, height: number): ChartPoint[] {
  const valid = points.filter(isFinitePoint);
  if (valid.length === 0 || !Number.isFinite(width) || !Number.isFinite(height)) return [];

  const times = valid.map((point) => point.t);
  const prices = valid.map((point) => point.priceCents);
  const minT = Math.min(...times);
  const minPrice = Math.min(...prices);
  const timeSpan = Math.max(...times) - minT;
  const priceSpan = Math.max(...prices) - minPrice;
  const lastIndex = valid.length - 1;

  return valid.map((point, index) => {
    let x = width / 2;
    if (timeSpan > 0) x = ((point.t - minT) / timeSpan) * width;
    else if (lastIndex > 0) x = (index / lastIndex) * width;
    const y = priceSpan > 0 ? height - ((point.priceCents - minPrice) / priceSpan) * height : height / 2;
    return { x, y };
  });
}

/** "M x y L x y ..." through the points; empty string when there are none. */
export function buildLinePath(coords: ChartPoint[]): string {
  if (coords.length === 0) return '';
  return coords.map((coord, index) => `${index === 0 ? 'M' : 'L'} ${format(coord)}`).join(' ');
}

/** The line closed down to the bottom edge, for the light fill. Needs two points to enclose an area. */
export function buildAreaPath(coords: ChartPoint[], height: number): string {
  if (coords.length < 2) return '';
  const first = coords[0];
  const last = coords[coords.length - 1];
  const floor = (coord: ChartPoint): string => format({ x: coord.x, y: height });
  return `${buildLinePath(coords)} L ${floor(last)} L ${floor(first)} Z`;
}

/** True when the series ends at or above where it started: the chart is drawn as a gain. */
export function isUp(points: SeriesPoint[]): boolean {
  const valid = points.filter(isFinitePoint);
  if (valid.length < 2) return true;
  return valid[valid.length - 1].priceCents >= valid[0].priceCents;
}
