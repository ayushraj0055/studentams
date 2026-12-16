import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbDir = path.resolve(__dirname, '../../database');

async function main() {
  const schemaSql = await fs.readFile(path.join(dbDir, 'schema.sql'), 'utf8');
  const sampleSql = await fs.readFile(path.join(dbDir, 'sample_data.sql'), 'utf8');

  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
  });

  try {
    console.log(`Connecting to MySQL at ${env.db.host}:${env.db.port} as ${env.db.user}...`);
    await conn.query(schemaSql);
    console.log('Imported database/schema.sql successfully.');
    await conn.query(sampleSql);
    console.log('Imported database/sample_data.sql successfully.');

    const [tables] = await conn.query('SHOW TABLES FROM student_ams_db');
    console.log(`Verified ${tables.length} tables in student_ams_db.`);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('Database initialization failed:', err.message);
  process.exit(1);
});
