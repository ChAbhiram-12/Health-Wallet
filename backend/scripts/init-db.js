import { Database } from '../database/db.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = join(__dirname, '../database/health_wallet.db');
const db = new Database(dbPath);

console.log('Database initialized successfully!');
console.log('You can now start the server with: npm start');

setTimeout(async () => {
  await db.close();
  process.exit(0);
}, 1000);

