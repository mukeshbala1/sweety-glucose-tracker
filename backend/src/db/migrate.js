import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closePool, createPool } from './pool.js';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_MIGRATIONS_DIR = path.join(__dirname, 'migrations');

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      checksum TEXT NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

function sha256(content) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

async function listMigrationFiles(migrationsDir) {
  const entries = await fs.readdir(migrationsDir, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && /^\d+_.+\.sql$/.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

export async function runMigrations({
  pool,
  migrationsDir = DEFAULT_MIGRATIONS_DIR,
  logger = console,
} = {}) {
  const ownsPool = !pool;
  const activePool = pool || createPool(env.directDatabaseUrl || env.databaseUrl);
  const client = await activePool.connect();

  try {
    await ensureMigrationsTable(client);
    const files = await listMigrationFiles(migrationsDir);
    const { rows: appliedRows } = await client.query(
      'SELECT filename, checksum FROM schema_migrations ORDER BY filename ASC',
    );
    const appliedMap = new Map(appliedRows.map((row) => [row.filename, row.checksum]));

    const applied = [];
    const skipped = [];

    for (const filename of files) {
      const fullPath = path.join(migrationsDir, filename);
      const sql = await fs.readFile(fullPath, 'utf8');
      const checksum = sha256(sql);

      if (appliedMap.has(filename)) {
        const previousChecksum = appliedMap.get(filename);
        if (previousChecksum !== checksum) {
          throw new Error(
            `Checksum mismatch for already-applied migration "${filename}". Never edit applied migrations; add a new versioned file instead.`,
          );
        }
        skipped.push(filename);
        continue;
      }

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query(
          'INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2)',
          [filename, checksum],
        );
        await client.query('COMMIT');
        applied.push(filename);
        logger?.log?.(`[migrate] Applied ${filename}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`Migration "${filename}" failed: ${error.message}`);
      }
    }

    return { applied, skipped, total: files.length };
  } finally {
    client.release();
    if (ownsPool) {
      await closePool(activePool);
    }
  }
}

export async function getMigrationStatus({
  pool,
  migrationsDir = DEFAULT_MIGRATIONS_DIR,
} = {}) {
  const ownsPool = !pool;
  const activePool = pool || createPool(env.directDatabaseUrl || env.databaseUrl);
  const client = await activePool.connect();

  try {
    await ensureMigrationsTable(client);
    const files = await listMigrationFiles(migrationsDir);
    const { rows } = await client.query(
      'SELECT filename, applied_at FROM schema_migrations ORDER BY filename ASC',
    );
    const appliedSet = new Map(rows.map((row) => [row.filename, row.applied_at]));

    return files.map((filename) => ({
      filename,
      applied: appliedSet.has(filename),
      appliedAt: appliedSet.get(filename) || null,
    }));
  } finally {
    client.release();
    if (ownsPool) {
      await closePool(activePool);
    }
  }
}

async function runCli() {
  const isStatus = process.argv.includes('--status');

  if (isStatus) {
    const status = await getMigrationStatus();
    // eslint-disable-next-line no-console
    console.table(status);
    return;
  }

  const result = await runMigrations();
  // eslint-disable-next-line no-console
  console.log(
    `[migrate] Complete — applied: ${result.applied.length}, skipped: ${result.skipped.length}, total: ${result.total}`,
  );
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  runCli().catch((error) => {
    // eslint-disable-next-line no-console
    console.error('[migrate] Error:', error.message);
    process.exitCode = 1;
  });
}
