import { Pool, type PoolClient } from 'pg';

export type QueryDB = Pick<PoolClient, 'query'>;
export async function withDatabase<T>(fn: (db: PoolClient) => Promise<T>, writing = false): Promise<T> {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured');
  // A short-lived pool avoids keeping open connections in paused serverless functions.
  // Use the pooled connection URL from Neon or your PostgreSQL provider.
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1, connectionTimeoutMillis: 10000, statement_timeout: 15000 });
  const db = await pool.connect().catch(async e => {await pool.end(); throw e;});
  try {
    if (writing) {
      await db.query('BEGIN ISOLATION LEVEL READ COMMITTED');
      // All booking writes take this transaction-scoped lock before reading availability.
      // The next statement sees the prior writer's committed changes across all app instances.
      await db.query('SELECT pg_advisory_xact_lock(724935108)');
    }
    const result = await fn(db);
    if (writing) await db.query('COMMIT');
    return result;
  } catch (e) {
    if (writing) await db.query('ROLLBACK');
    throw e;
  } finally { db.release(); await pool.end(); }
}
