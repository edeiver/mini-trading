import { StockList } from '../../features/stocks/StockList';
import { useStocks } from '../../features/stocks/useStocks';

export default function Markets() {
  const { stocks } = useStocks();
  return <StockList stocks={stocks} />;
}
