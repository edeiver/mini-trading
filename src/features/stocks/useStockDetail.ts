// One stock from the server, with its request status and a retry. "notFound" is a 404 STOCK_NOT_FOUND,
// kept apart from other errors because retrying it would not help.
import { useRequest } from '../../hooks/useRequest';
import { ApiError } from '../../services/http';
import { fetchStockDetail } from './api';
import type { StockDetail } from './types';

export type UseStockDetailResult = {
  status: 'loading' | 'error' | 'notFound' | 'success';
  stock: StockDetail | null;
  retry: () => void;
};

const isNotFound = (error: Error | null): boolean =>
  error instanceof ApiError && error.code === 'STOCK_NOT_FOUND';

// An empty symbol would ask for "/stocks/", which is the list route: answer "not found" without a request.
const missingSymbol = () => Promise.reject(new ApiError(404, 'STOCK_NOT_FOUND', 'No symbol.'));

export function useStockDetail(symbol: string): UseStockDetailResult {
  const { status, data, error, retry } = useRequest(
    (signal) => (symbol ? fetchStockDetail(symbol, signal) : missingSymbol()),
    [symbol],
  );

  if (status === 'error' && isNotFound(error)) return { status: 'notFound', stock: null, retry };
  return { status, stock: data, retry };
}
