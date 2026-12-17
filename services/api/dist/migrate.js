import { readFile } from 'node:fs/promises';
export async function runMigration(pool, migrationPath) {
    const sql = await readFile(migrationPath, 'utf8');
    await pool.query(sql);
}
