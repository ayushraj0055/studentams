import { createApp } from './app.js';
import { testConnection } from './config/db.js';
import { env } from './config/env.js';

const app = createApp();

async function bootstrap() {
  try {
    await testConnection();
    console.log(`[MySQL] Connected to ${env.db.database} at ${env.db.host}:${env.db.port}`);
  } catch (err) {
    console.warn(
      `[MySQL] Warning: Could not connect to ${env.db.database} (${err.message}). Ensure MySQL is running and schema.sql is imported.`
    );
  }

  app.listen(env.port, () => {
    console.log(`[StudentAMS API] Listening on http://localhost:${env.port}`);
  });
}

bootstrap();
