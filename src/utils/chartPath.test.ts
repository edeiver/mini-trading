import { describe, expect, it } from '@jest/globals';

import { buildAreaPath, buildLinePath, isUp, toChartPoints, type SeriesPoint } from './chartPath';

const series = (...prices: number[]): SeriesPoint[] =>
  prices.map((priceCents, index) => ({ t: index * 10, priceCents }));

const noNaN = (coords: { x: number; y: number }[]) =>
  coords.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y));

describe('toChartPoints', () => {
  it('returns nothing for an empty series', () => {
    expect(toChartPoints([], 100, 50)).toEqual([]);
  });

  it('centers a single point', () => {
    expect(toChartPoints(series(19428), 100, 50)).toEqual([{ x: 50, y: 25 }]);
  });

  it('draws a flat series as a horizontal line at mid height, without NaN', () => {
    const coords = toChartPoints(series(500, 500, 500), 100, 50);
    expect(coords).toEqual([
      { x: 0, y: 25 },
      { x: 50, y: 25 },
      { x: 100, y: 25 },
    ]);
    expect(noNaN(coords)).toBe(true);
  });

  it('puts the lowest price at the bottom and the highest at the top', () => {
    expect(toChartPoints(series(100, 200, 150), 100, 50)).toEqual([
      { x: 0, y: 50 },
      { x: 50, y: 0 },
      { x: 100, y: 25 },
    ]);
  });

  it('spaces points by time, not by position', () => {
    const points = [
      { t: 0, priceCents: 100 },
      { t: 10, priceCents: 200 },
      { t: 40, priceCents: 100 },
    ];
    expect(toChartPoints(points, 100, 50).map(({ x }) => x)).toEqual([0, 25, 100]);
  });

  it('spreads points evenly when they all share one time', () => {
    const points = [100, 200, 150].map((priceCents) => ({ t: 5, priceCents }));
    const coords = toChartPoints(points, 100, 50);
    expect(coords.map(({ x }) => x)).toEqual([0, 50, 100]);
    expect(noNaN(coords)).toBe(true);
  });

  it('skips points with a non-finite time or price', () => {
    const points = [
      ...series(100, 200),
      { t: NaN, priceCents: 300 },
      { t: 30, priceCents: Infinity },
      { t: 40, priceCents: -Infinity },
    ];
    expect(toChartPoints(points, 100, 50)).toEqual(toChartPoints(series(100, 200), 100, 50));
  });

  it('puts every point at the origin in a zero-sized box', () => {
    expect(toChartPoints(series(100, 200, 150), 0, 0)).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ]);
  });

  it('gives no points for a width or height that is not a number (before layout)', () => {
    expect(toChartPoints(series(100, 200), NaN, 50)).toEqual([]);
    expect(toChartPoints(series(100, 200), 100, Infinity)).toEqual([]);
  });
});

describe('buildLinePath', () => {
  it('is empty without points', () => {
    expect(buildLinePath([])).toBe('');
  });

  it('is a lone move for one point', () => {
    expect(buildLinePath([{ x: 50, y: 25 }])).toBe('M 50 25');
  });

  it('joins the points with lines and rounds to two decimals', () => {
    expect(
      buildLinePath([
        { x: 0, y: 50 },
        { x: 33.3333, y: 0.004 },
        { x: 100, y: 25.5 },
      ]),
    ).toBe('M 0 50 L 33.33 0 L 100 25.5');
  });
});

describe('buildAreaPath', () => {
  it('is empty for fewer than two points', () => {
    expect(buildAreaPath([], 50)).toBe('');
    expect(buildAreaPath([{ x: 50, y: 25 }], 50)).toBe('');
  });

  it('follows the line, drops to the bottom and closes', () => {
    const coords = toChartPoints(series(100, 200, 150), 100, 50);
    expect(buildAreaPath(coords, 50)).toBe('M 0 50 L 50 0 L 100 25 L 100 50 L 0 50 Z');
  });
});

describe('isUp', () => {
  it('is true when the last price is above the first', () => {
    expect(isUp(series(100, 90, 120))).toBe(true);
  });

  it('is false when the last price is below the first', () => {
    expect(isUp(series(100, 120, 90))).toBe(false);
  });

  it('ignores points that are not finite', () => {
    expect(isUp([{ t: 0, priceCents: 100 }, { t: 5, priceCents: NaN }, { t: 10, priceCents: 120 }])).toBe(true);
    expect(isUp([{ t: 0, priceCents: 100 }, { t: 5, priceCents: 500 }, { t: 10, priceCents: NaN }])).toBe(true);
    expect(isUp([{ t: 0, priceCents: 100 }, { t: 5, priceCents: NaN }, { t: 10, priceCents: 90 }])).toBe(false);
  });

  it('counts an unchanged series, one point and no points as up', () => {
    expect(isUp(series(100, 100))).toBe(true);
    expect(isUp(series(100))).toBe(true);
    expect(isUp([])).toBe(true);
  });
});
