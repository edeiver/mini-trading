// Money text for the whole app. Built from integers, string padding and one regex:
// no Intl, no toLocaleString, no toFixed, so iOS and Android print the same text.
// Any invalid input (NaN, Infinity, decimals, unsafe integers) prints INVALID instead of throwing,
// so one bad value never crashes a list.

export const INVALID = '--';

const THOUSANDS = /\B(?=(\d{3})+(?!\d))/g;

// Market cap units in cents, largest first.
const CAP_UNITS = [
  { suffix: 'T', cents: 100_000_000_000_000 },
  { suffix: 'B', cents: 100_000_000_000 },
  { suffix: 'M', cents: 100_000_000 },
] as const;
// 1000.00 of a unit, counted in hundredths: a value that rounds to it moves to the bigger unit.
const ROLLOVER = 100_000;

const group = (digits: string): string => digits.replace(THOUSANDS, ',');

// Integer division without float error.
const divide = (a: number, b: number): number => (a - (a % b)) / b;

// "+" for gains, "-" for losses, nothing for zero (also -0).
function signOf(value: number): string {
  if (value > 0) return '+';
  if (value < 0) return '-';
  return '';
}

// 19428, 2 -> "194.28". `units` is a non-negative integer.
function toDecimal(units: number, decimals: number): string {
  const digits = String(units).padStart(decimals + 1, '0');
  const whole = digits.slice(0, digits.length - decimals);
  return `${group(whole)}.${digits.slice(digits.length - decimals)}`;
}

export function formatPrice(cents: number): string {
  if (!Number.isSafeInteger(cents)) return INVALID;
  const sign = cents < 0 ? '-' : '';
  return `${sign}$${toDecimal(Math.abs(cents), 2)}`;
}

// A change in cents with its sign: 351 -> "+$3.51", -351 -> "-$3.51", 0 -> "$0.00".
export function formatSignedPrice(cents: number): string {
  if (!Number.isSafeInteger(cents)) return INVALID;
  return `${signOf(cents)}${formatPrice(Math.abs(cents))}`;
}

// Basis points: 184 -> "+1.84%", -62 -> "-0.62%", 0 -> "0.00%".
export function formatPercent(basisPoints: number): string {
  if (!Number.isSafeInteger(basisPoints)) return INVALID;
  return `${signOf(basisPoints)}${toDecimal(Math.abs(basisPoints), 2)}%`;
}

// The only place that turns price and previous close into a change, in integer basis points.
// Rounds half away from zero. NaN (shown as INVALID) when an input is invalid or prev <= 0.
export function changeBasisPoints(priceCents: number, prevCloseCents: number): number {
  if (!Number.isSafeInteger(priceCents) || !Number.isSafeInteger(prevCloseCents)) return NaN;
  if (prevCloseCents <= 0) return NaN;
  const scaled = Math.abs(priceCents - prevCloseCents) * 20_000 + prevCloseCents;
  if (!Number.isSafeInteger(scaled)) return NaN;
  const bps = divide(scaled, 2 * prevCloseCents);
  return priceCents < prevCloseCents && bps !== 0 ? -bps : bps;
}

// Divides and rounds half up, in integers.
const roundedDivide = (a: number, b: number): number => divide(a, b) + (2 * (a % b) >= b ? 1 : 0);

// 296000000000000 -> "$2.96T". Under one million it falls back to the price format.
export function formatMarketCap(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0) return INVALID;
  const index = CAP_UNITS.findIndex((unit) => cents >= unit.cents);
  if (index === -1) return formatPrice(cents);
  let unit = CAP_UNITS[index];
  let hundredths = roundedDivide(cents, unit.cents / 100);
  if (hundredths >= ROLLOVER && index > 0) {
    unit = CAP_UNITS[index - 1];
    hundredths = roundedDivide(cents, unit.cents / 100);
  }
  return `$${toDecimal(hundredths, 2)}${unit.suffix}`;
}
