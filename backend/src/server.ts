import 'dotenv/config';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db/database.js';

const config = loadConfig();
const db = openDatabase(config.databaseFile);
const app = createApp({ db, ...config });

app.listen(config.port, () => {
  console.log(`Event booking API listening on http://localhost:${config.port}`);
});
