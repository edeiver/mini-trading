// One function per server route.
import { getJson } from '../../services/http';
import type { Period, StockDetail, StockHistory, StockListResponse, StockSummary } from './types';

export async function fetchStocks(signal?: AbortSignal): Promise<StockSummary[]> {
  const { stocks } = await getJson<StockListResponse>('/stocks', signal);
  return stocks;
}

export function fetchStockDetail(symbol: string, signal?: AbortSignal): Promise<StockDetail> {
  return getJson<StockDetail>(`/stocks/${encodeURIComponent(symbol)}`, signal);
}

export function fetchStockHistory(
  symbol: string,
  period: Period,
  signal?: AbortSignal,
): Promise<StockHistory> {
  const path = `/stocks/${encodeURIComponent(symbol)}/history?period=${encodeURIComponent(period)}`;
  return getJson<StockHistory>(path, signal);
}
