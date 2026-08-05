import { createApp } from './app.js';
import { testDatabaseConnection } from './config/db.js';
import { env } from './config/env.js';

async function start() {
  try {
    await testDatabaseConnection();
    console.log('Database connection OK');
  } catch (err) {
    console.error('Database connection failed:', err);
    process.exit(1);
  }

  const app = createApp();

  /** Listen on all interfaces so phones / other devices on the LAN can reach the API (not just localhost). */
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`Palu API listening on http://0.0.0.0:${env.port}`);
  });
}

void start();
