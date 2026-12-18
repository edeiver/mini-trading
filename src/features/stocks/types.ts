// Shapes of the mock server responses (see "Mock backend contract" in docs/plan.md).
// Every price is an integer number of cents.

export const PERIODS = ['1D', '1W', '1M', '1Y'] as const;

export type Period = (typeof PERIODS)[number];

export type StockSummary = {
  symbol: string;
  name: string;
  exchange: string;
  priceCents: number;
  prevCloseCents: number;
};

export type StockDetail = StockSummary & {
  openCents: number;
  highCents: number;
  lowCents: number;
  marketCapCents: number;
};

export type HistoryPoint = {
  t: number;
  priceCents: number;
};

export type StockListResponse = {
  stocks: StockSummary[];
};

export type StockHistory = {
  symbol: string;
  period: Period;
  points: HistoryPoint[];
};
