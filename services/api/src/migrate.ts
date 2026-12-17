import { readFile } from 'node:fs/promises'
import type { Pool } from 'pg'

export async function runMigration(
  pool: Pool,
  migrationPath: string,
): Promise<void> {
  const sql = await readFile(migrationPath, 'utf8')
  await pool.query(sql)
}
