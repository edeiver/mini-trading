// The history of one stock for one period, with its request status and a retry.
// Changing the symbol or the period drops the old points at once (see useRequest), so a chart never
// shows the previous period while the new one loads. There is no cache: going back refetches.
import { useRequest } from '../../hooks/useRequest';
import { fetchStockHistory } from './api';
import type { HistoryPoint, Period } from './types';

const NONE: HistoryPoint[] = [];

export type UseStockHistoryResult = {
  status: 'loading' | 'error' | 'success';
  points: HistoryPoint[];
  retry: () => void;
};

export function useStockHistory(symbol: string, period: Period): UseStockHistoryResult {
  const { status, data, retry } = useRequest(
    (signal) => fetchStockHistory(symbol, period, signal),
    [symbol, period],
  );
  return { status, points: data?.points ?? NONE, retry };
}
