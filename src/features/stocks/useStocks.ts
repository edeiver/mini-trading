// The stock list from the server, with its request status and a retry. Prices are not live yet.
import { useRequest } from '../../hooks/useRequest';
import { fetchStocks } from './api';
import type { StockSummary } from './types';

const NONE: StockSummary[] = [];

type UseStocksResult = {
  status: 'loading' | 'error' | 'success';
  stocks: StockSummary[];
  retry: () => void;
};

export function useStocks(): UseStocksResult {
  const { status, data, retry } = useRequest(fetchStocks, []);
  return { status, stocks: data ?? NONE, retry };
}
