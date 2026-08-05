import dns from 'node:dns';
import pg from 'pg';
import { env } from './env.js';

/** Prefer IPv4 when the DB hostname has A + AAAA records (avoids ENETUNREACH on WSL2 / broken IPv6). */
dns.setDefaultResultOrder('ipv4first');

export const pool = new pg.Pool({
  connectionString: env.databaseUrl,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

export async function testDatabaseConnection(): Promise<void> {
  await pool.query('SELECT 1');
}
