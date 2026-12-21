import { describe, expect, it } from '@jest/globals';

import {
  changeBasisPoints,
  formatMarketCap,
  formatPercent,
  formatPrice,
  formatSignedPrice,
  INVALID,
} from './money';

const invalid = [NaN, Infinity, -Infinity, 1.5, Number.MAX_SAFE_INTEGER + 1];

describe('formatPrice', () => {
  it.each([
    [19428, '$194.28'],
    [5, '$0.05'],
    [0, '$0.00'],
    [100000000, '$1,000,000.00'],
    [-250, '-$2.50'],
    [1, '$0.01'],
    [99, '$0.99'],
    [100, '$1.00'],
    [-5, '-$0.05'],
    [-0, '$0.00'],
  ])('formats %p as %p', (cents, text) => {
    expect(formatPrice(cents)).toBe(text);
  });

  it.each(invalid)('returns the placeholder for %p', (value) => {
    expect(formatPrice(value)).toBe(INVALID);
  });
});

describe('formatSignedPrice', () => {
  it.each([
    [351, '+$3.51'],
    [-351, '-$3.51'],
    [0, '$0.00'],
    [-0, '$0.00'],
    [5, '+$0.05'],
    [-5, '-$0.05'],
    [123456789, '+$1,234,567.89'],
  ])('formats %p as %p', (cents, text) => {
    expect(formatSignedPrice(cents)).toBe(text);
  });

  it.each(invalid)('returns the placeholder for %p', (value) => {
    expect(formatSignedPrice(value)).toBe(INVALID);
  });
});

describe('formatPercent', () => {
  it.each([
    [184, '+1.84%'],
    [-62, '-0.62%'],
    [5, '+0.05%'],
    [0, '0.00%'],
    [-0, '0.00%'],
    [123456, '+1,234.56%'],
  ])('formats %p as %p', (bps, text) => {
    expect(formatPercent(bps)).toBe(text);
  });

  it.each(invalid)('returns the placeholder for %p', (value) => {
    expect(formatPercent(value)).toBe(INVALID);
  });
});

describe('changeBasisPoints', () => {
  it('gives +0.92% for MSFT 42850 vs 42459', () => {
    expect(changeBasisPoints(42850, 42459)).toBe(92);
    expect(formatPercent(changeBasisPoints(42850, 42459))).toBe('+0.92%');
  });

  it('gives -1.15% for NVDA 13645 vs 13804', () => {
    expect(formatPercent(changeBasisPoints(13645, 13804))).toBe('-1.15%');
  });

  it('gives 0.00% when the price did not move', () => {
    expect(formatPercent(changeBasisPoints(100, 100))).toBe('0.00%');
  });

  it('keeps the minus sign for a small loss', () => {
    expect(formatPercent(changeBasisPoints(99950, 100000))).toBe('-0.05%');
  });

  it('rounds a loss smaller than half a basis point to 0.00% without a minus sign', () => {
    expect(changeBasisPoints(99999999, 100000000)).toBe(0);
    expect(formatPercent(changeBasisPoints(99999999, 100000000))).toBe('0.00%');
  });

  it('gives the placeholder when the previous close is 0 or an input is invalid', () => {
    expect(formatPercent(changeBasisPoints(100, 0))).toBe(INVALID);
    expect(formatPercent(changeBasisPoints(0, 0))).toBe(INVALID);
    expect(formatPercent(changeBasisPoints(NaN, 100))).toBe(INVALID);
    expect(formatPercent(changeBasisPoints(1.5, 100))).toBe(INVALID);
  });
});

describe('formatMarketCap', () => {
  it.each([
    [296000000000000, '$2.96T'],
    [318000000000000, '$3.18T'],
    [150000000000, '$1.50B'],
    [250000000, '$2.50M'],
    [99999600000000, '$1.00T'],
    [0, '$0.00'],
    [-0, '$0.00'],
    [5, '$0.05'],
  ])('formats %p as %p', (cents, text) => {
    expect(formatMarketCap(cents)).toBe(text);
  });

  it.each([...invalid, -1])('returns the placeholder for %p', (value) => {
    expect(formatMarketCap(value)).toBe(INVALID);
  });
});
