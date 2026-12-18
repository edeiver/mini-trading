// REST routes. No clock and no I/O here: the caller injects `stocks` and `now`.
import express from 'express';

import { buildHistory, PERIODS } from './history.mjs';

const LIST_FIELDS = ['symbol', 'name', 'exchange', 'priceCents', 'prevCloseCents'];
const VALID_PERIODS = Object.keys(PERIODS);

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function pick(stock, fields) {
  return Object.fromEntries(fields.map((field) => [field, stock[field]]));
}

/** `period` must be exactly one of the known keys (own keys only, so "constructor" is rejected). */
function parsePeriod(value) {
  if (typeof value === 'string' && Object.hasOwn(PERIODS, value)) return value;
  throw new ApiError(400, 'INVALID_PERIOD', `Query param "period" is required and must be one of: ${VALID_PERIODS.join(', ')}.`);
}

export function createApp({ stocks, now, market }) {
  const bySymbol = new Map(stocks.map((stock) => [stock.symbol, stock]));
  const app = express();
  app.disable('x-powered-by');

  function findStock(req) {
    const stock = bySymbol.get(req.params.symbol.toUpperCase());
    if (!stock) throw new ApiError(404, 'STOCK_NOT_FOUND', `No stock with symbol "${req.params.symbol}".`);
    return stock;
  }

  /** The seed stock with the live price, high and low laid over it. */
  function live(stock) {
    return { ...stock, ...market.snapshot(stock.symbol) };
  }

  app.get('/stocks', (req, res) => {
    res.json({ stocks: stocks.map((stock) => pick(live(stock), LIST_FIELDS)) });
  });

  app.get('/stocks/:symbol', (req, res) => {
    res.json(live(findStock(req)));
  });

  app.get('/stocks/:symbol/history', (req, res) => {
    const stock = findStock(req);
    const period = parsePeriod(req.query.period);
    const { symbol, priceCents, openCents, lowCents, highCents } = live(stock);
    const points = buildHistory({ symbol, period, priceCents, openCents, lowCents, highCents, now: now() });
    res.json({ symbol, period, points });
  });

  app.use((req, res, next) => {
    next(new ApiError(404, 'ROUTE_NOT_FOUND', `No route for ${req.method} ${req.path}.`));
  });

  // Express identifies an error handler by its 4 arguments, so `next` must stay.
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    if (error instanceof ApiError) {
      res.status(error.status).json({ error: { code: error.code, message: error.message } });
      return;
    }
    // Client errors raised by Express itself (e.g. a malformed URL) are answered as a 400.
    if (Number.isInteger(error.status) && error.status >= 400 && error.status < 500) {
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'The request could not be parsed.' } });
      return;
    }
    console.error(error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error.' } });
  });

  return app;
}
