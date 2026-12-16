import { createApp } from './app.js';
import { testConnection } from './config/db.js';
import { env } from './config/env.js';

const app = createApp();

app.listen(env.port, '0.0.0.0', () => {
  console.log(`[StudentAMS API] Listening on http://0.0.0.0:${env.port}`);

  testConnection()
    .then(() => {
      console.log(`[MySQL] Connected to ${env.db.database} at ${env.db.host}:${env.db.port}`);
    })
    .catch((err) => {
      console.warn(
        `[MySQL] Warning: Could not connect to ${env.db.database} (${err.message}). Running with Demo Mode fallback until MySQL is configured.`
      );
    });
});
