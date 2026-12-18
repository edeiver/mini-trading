// Boot: the only place that reads the clock, the seed file and the environment.
import { readFileSync } from 'node:fs';
import process from 'node:process';

import { createApp } from './http.mjs';
import { createMarket } from './market.mjs';
import { createWebSocketServer } from './ws.mjs';

const stocks = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'));
const port = Number(process.env.PORT) || 3000;
const market = createMarket({ stocks, random: Math.random });

// 0.0.0.0 so a phone on the same Wi-Fi can reach the server.
const server = createApp({ stocks, now: Date.now, market }).listen(port, '0.0.0.0', () => {
  console.log(`Mini Trading server listening on http://0.0.0.0:${port}`);
});
createWebSocketServer({ server, market, now: Date.now });
