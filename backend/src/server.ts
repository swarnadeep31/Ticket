import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { connectDatabase } from './db/database.js';
import { createGoogleVerifier } from './services/googleVerifier.js';

const config = loadConfig();
const db = await connectDatabase(config.mongoUri, config.databaseName);
const app = createApp({
  db,
  ...config,
  google: config.googleClientId
    ? { clientId: config.googleClientId, verifier: createGoogleVerifier(config.googleClientId) }
    : undefined,
});

const server = app.listen(config.port, () => {
  console.log(`Event booking API listening on http://localhost:${config.port} (database "${config.databaseName}")`);
});

// Close the MongoDB connection cleanly when the host (e.g. Render) stops the service.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close();
    db.close().finally(() => process.exit(0));
  });
}
