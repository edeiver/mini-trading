import { describe, expect, it } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';

import {
  darkColors,
  fontFamilies,
  lightColors,
  makeStyles,
  themes,
  typography,
  useTheme,
  useThemedStyles,
} from './index';

const hex = /^#[0-9A-F]{6}$/;

// Module-level factory: required for memoization (an inline arrow would rebuild every render).
// flexDirection: 'row' also checks that makeStyles keeps literal style types.
const useStyles = makeStyles((theme) => ({
  box: { backgroundColor: theme.colors.surface, flexDirection: 'row' },
}));

describe('theme', () => {
  it('has the same color roles in light and dark', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
  });

  it('uses valid #RRGGBB colors', () => {
    [...Object.values(lightColors), ...Object.values(darkColors)].forEach((value) => {
      expect(value).toMatch(hex);
    });
  });

  it('uses only font families that the app loads', () => {
    const loaded: string[] = Object.values(fontFamilies);
    Object.values(typography).forEach(({ fontFamily }) => {
      expect(loaded).toContain(fontFamily);
    });
  });

  it('forces the light theme for now', async () => {
    const { result } = await renderHook(() => useTheme());
    expect(result.current).toBe(themes.light);
  });

  it('memoizes themed styles across re-renders', async () => {
    const { result, rerender } = await renderHook(() => useThemedStyles(useStyles));
    const first = result.current;
    await rerender({});
    expect(result.current).toBe(first);
    expect(first.box.backgroundColor).toBe(lightColors.surface);
  });
});
