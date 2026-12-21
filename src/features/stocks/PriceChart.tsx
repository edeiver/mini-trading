// Line chart of a price series: dashed gridlines, a light area, the line and a dot on the last price.
// It takes its width from its own layout and draws nothing until it has one. Green when the series
// ends above where it started, red otherwise.
import { memo, useCallback, useMemo, useState } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { makeStyles, sizes, useTheme, useThemedStyles } from '../../theme';
import { chart } from '../../theme/tokens';
import { buildAreaPath, buildLinePath, isUp, toChartPoints } from '../../utils/chartPath';
import type { HistoryPoint } from './types';

type PriceChartProps = { points: HistoryPoint[] };

const createStyles = makeStyles(() => ({
  box: { width: '100%', height: sizes.chartHeight },
}));

// Room around the drawing so the end dot and the thick line are not cut at the edges.
const MARGIN = chart.dotRadius;

export const PriceChart = memo(function PriceChart({ points }: PriceChartProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [width, setWidth] = useState(0);
  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width),
    [],
  );

  const innerWidth = width - 2 * MARGIN;
  const innerHeight = sizes.chartHeight - 2 * MARGIN;
  const shape = useMemo(() => {
    const coords = toChartPoints(points, innerWidth, innerHeight);
    return {
      coords,
      line: buildLinePath(coords),
      area: buildAreaPath(coords, innerHeight),
    };
  }, [points, innerWidth, innerHeight]);

  const color = isUp(points) ? colors.gain : colors.loss;
  const end = shape.coords[shape.coords.length - 1];

  return (
    <View style={styles.box} onLayout={handleLayout} accessibilityRole="image" accessibilityLabel="Price chart">
      {width > 0 && (
        <Svg width={width} height={sizes.chartHeight} viewBox={`${-MARGIN} ${-MARGIN} ${width} ${sizes.chartHeight}`}>
          {chart.gridFractions.map((fraction) => (
            <Line
              key={fraction}
              x1={0}
              x2={innerWidth}
              y1={fraction * innerHeight}
              y2={fraction * innerHeight}
              stroke={colors.outlineVariant}
              strokeWidth={sizes.border}
              strokeDasharray={chart.gridDash}
            />
          ))}
          <Path d={shape.area} fill={color} fillOpacity={chart.areaOpacity} />
          <Path
            d={shape.line}
            fill="none"
            stroke={color}
            strokeWidth={chart.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {end && <Circle cx={end.x} cy={end.y} r={chart.dotRadius} fill={color} />}
        </Svg>
      )}
    </View>
  );
});
