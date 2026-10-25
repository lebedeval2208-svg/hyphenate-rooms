import { readFile } from 'node:fs/promises';
import pg from 'pg';
if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in .env.local or your environment before migrating.');
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query('BEGIN');
  await client.query('SELECT pg_advisory_xact_lock(724935109)');
  await client.query(await readFile(new URL('../db/001-bookings.sql', import.meta.url), 'utf8'));
  await client.query('COMMIT');
  console.log('Booking database is ready.');
} catch (e) { await client.query('ROLLBACK'); throw e; }
finally { await client.end(); }
