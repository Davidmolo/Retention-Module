import mysql from 'mysql2/promise';

const globalForDb = globalThis as unknown as { __mysqlPool?: mysql.Pool };

let poolResetPromise: Promise<void> | null = null;

function isTransientDbError(err: unknown): boolean {
  const code = (err as NodeJS.ErrnoException)?.code;
  return (
    code === 'ECONNRESET' ||
    code === 'PROTOCOL_CONNECTION_LOST' ||
    code === 'EPIPE' ||
    code === 'ECONNREFUSED'
  );
}

export async function resetPool(): Promise<void> {
  const old = globalForDb.__mysqlPool;
  globalForDb.__mysqlPool = undefined;
  if (old) {
    try {
      await old.end();
    } catch {
      /* ignore */
    }
  }
}

async function safeResetPool(): Promise<void> {
  if (!poolResetPromise) {
    poolResetPromise = resetPool().finally(() => {
      poolResetPromise = null;
    });
  }
  await poolResetPromise;
}

function createPool(): mysql.Pool {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not set');
  }

  const pool = mysql.createPool({
    uri: url,
    connectionLimit: 10,
    waitForConnections: true,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10_000,
    maxIdle: 5,
    idleTimeout: 60_000,
  });

  const runQuery = pool.query.bind(pool);
  pool.query = (async (sql: unknown, values?: unknown) => {
    try {
      return await runQuery(sql, values);
    } catch (err) {
      if (!isTransientDbError(err)) throw err;
      try {
        return await runQuery(sql, values);
      } catch (err2) {
        if (!isTransientDbError(err2)) throw err2;
        await safeResetPool();
        return getPool().query(sql, values);
      }
    }
  }) as typeof pool.query;

  return pool;
}

export function getPool(): mysql.Pool {
  if (!globalForDb.__mysqlPool) {
    globalForDb.__mysqlPool = createPool();
  }
  return globalForDb.__mysqlPool;
}