import { describe, expect, it } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { processColor } from 'react-native';
import type { ReactTestRendererJSON } from 'react-test-renderer';

import { lightColors } from '../../theme';
import { chart } from '../../theme/tokens';
import { PriceChart } from './PriceChart';
import type { HistoryPoint } from './types';

const series = (...prices: number[]): HistoryPoint[] =>
  prices.map((priceCents, index) => ({ t: index * 10, priceCents }));

const WIDTH = 328;
const MARGIN = chart.dotRadius; // the drawing is this far from each edge
const INNER_WIDTH = WIDTH - 2 * MARGIN;

type Props = Record<string, unknown>;

// react-native-svg draws native nodes named RNSVGPath, RNSVGLine and RNSVGCircle. Collect their props.
function collect(node: ReactTestRendererJSON | ReactTestRendererJSON[] | null, type: string): Props[] {
  if (!node) return [];
  if (Array.isArray(node)) return node.flatMap((child) => collect(child, type));
  const children = (node.children ?? []).filter((child) => typeof child !== 'string');
  const own = node.type === type ? [node.props] : [];
  return [...own, ...children.flatMap((child) => collect(child, type))];
}
const find = (type: string) => collect(screen.toJSON(), type);
// The native nodes get colors as { type, payload } with the color as a number.
const paint = (color: string) => ({ type: 0, payload: processColor(color) });

const layout = (width: number) =>
  fireEvent(screen.getByLabelText('Price chart'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width, height: 176 } },
  });

const show = async (points: HistoryPoint[], width = WIDTH) => {
  await render(<PriceChart points={points} />);
  await layout(width);
};

describe('PriceChart', () => {
  it('draws nothing until it has a width', async () => {
    await render(<PriceChart points={series(100, 200)} />);
    expect(find('RNSVGPath')).toHaveLength(0);
  });

  it('draws the gridlines, the area, the line and the end dot, sized from the layout', async () => {
    await show(series(100, 200, 150));
    expect(find('RNSVGLine')).toHaveLength(chart.gridFractions.length);
    const [area, line] = find('RNSVGPath');
    expect(String(line.d)).toMatch(new RegExp(`^M 0 .* L ${INNER_WIDTH} `));
    expect(String(area.d)).toMatch(/Z$/);
    expect(find('RNSVGCircle')[0].cx).toBe(INNER_WIDTH);
  });

  it('is green when the series ends above its start', async () => {
    await show(series(100, 90, 120));
    expect(find('RNSVGPath')[1].stroke).toEqual(paint(lightColors.gain));
    expect(find('RNSVGCircle')[0].fill).toEqual(paint(lightColors.gain));
  });

  it('is red when the series ends below its start', async () => {
    await show(series(100, 120, 90));
    expect(find('RNSVGPath')[1].stroke).toEqual(paint(lightColors.loss));
    expect(find('RNSVGPath')[0].fill).toEqual(paint(lightColors.loss));
  });

  it('follows a new width', async () => {
    await show(series(100, 200), 200);
    await layout(300);
    expect(find('RNSVGCircle')[0].cx).toBe(300 - 2 * MARGIN);
  });

  it('does not crash with no points, and draws only the dot for one point', async () => {
    await show([]);
    expect(find('RNSVGCircle')).toHaveLength(0);
    expect(find('RNSVGPath').every((path) => path.d === '')).toBe(true);
    await show(series(100));
    expect(find('RNSVGCircle')).toHaveLength(1);
  });
});
