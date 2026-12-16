import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbDir = path.resolve(__dirname, '../../database');

async function main() {
  const targetDb = env.db.database || 'student_ams_db';
  let schemaSql = await fs.readFile(path.join(dbDir, 'schema.sql'), 'utf8');
  let sampleSql = await fs.readFile(path.join(dbDir, 'sample_data.sql'), 'utf8');

  if (targetDb !== 'student_ams_db') {
    schemaSql = schemaSql.replaceAll('student_ams_db', targetDb);
    sampleSql = sampleSql.replaceAll('student_ams_db', targetDb);
  }

  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
    ...(env.db.ssl ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  try {
    console.log(`Connecting to MySQL at ${env.db.host}:${env.db.port} as ${env.db.user}...`);
    await conn.query(schemaSql);
    console.log('Imported database/schema.sql successfully.');
    await conn.query(sampleSql);
    console.log('Imported database/sample_data.sql successfully.');

    const [tables] = await conn.query(`SHOW TABLES FROM \`${targetDb.replace(/`/g, '')}\``);
    console.log(`Verified ${tables.length} tables in ${targetDb}.`);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('Database initialization failed:', err.message);
  process.exit(1);
});
