import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class Database {
  constructor(dbPath = join(__dirname, '..', 'health_wallet.db')) {
    // Use absolute path relative to this file if no path provided
    if (!dbPath) {
      dbPath = join(__dirname, 'health_wallet.db');
    }
    this.ready = false;
    this.initPromise = null;
    
    this.db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Error opening database:', err.message);
      } else {
        console.log('Connected to SQLite database');
        this.initPromise = this.initialize();
      }
    });

    // Promisify database methods
    // Custom run method to preserve lastID and changes
    this.run = (sql, params = []) => {
      return new Promise((resolve, reject) => {
        this.db.run(sql, params, function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({
              lastID: this.lastID,
              changes: this.changes
            });
          }
        });
      });
    };
    this.get = promisify(this.db.get.bind(this.db));
    this.all = promisify(this.db.all.bind(this.db));
    this.exec = promisify(this.db.exec.bind(this.db));
  }

  async checkColumnExists(tableName, columnName) {
    try {
      const columns = await this.all(`PRAGMA table_info(${tableName})`);
      return columns.some(col => col.name === columnName);
    } catch (error) {
      console.error(`Error checking column ${columnName} in ${tableName}:`, error);
      return false;
    }
  }

  async runMigrations() {
    try {
      // Check if extracted_text column exists in reports table
      const hasExtractedText = await this.checkColumnExists('reports', 'extracted_text');
      if (!hasExtractedText) {
        console.log('Adding extracted_text column to reports table...');
        await this.run('ALTER TABLE reports ADD COLUMN extracted_text TEXT');
        console.log('Added extracted_text column');
      }

      // Check if parsed column exists in reports table
      const hasParsed = await this.checkColumnExists('reports', 'parsed');
      if (!hasParsed) {
        console.log('Adding parsed column to reports table...');
        await this.run('ALTER TABLE reports ADD COLUMN parsed BOOLEAN DEFAULT 0');
        console.log('Added parsed column');
      }

      console.log('Database migrations completed');
    } catch (error) {
      // Ignore "duplicate column" errors (column already exists)
      if (!error.message.includes('duplicate column') && !error.message.includes('already exists')) {
        console.error('Error running migrations:', error);
        throw error;
      } else {
        console.log('Migration columns already exist');
      }
    }
  }

  async initialize() {
    try {
      const schemaPath = join(__dirname, 'schema.sql');
      const schema = readFileSync(schemaPath, 'utf8');
      
      // Execute entire schema using exec (handles multiple statements)
      await this.exec(schema);
      
      console.log('Database schema initialized');
      
      // Run migrations to add any missing columns
      await this.runMigrations();
      
      this.ready = true;
    } catch (error) {
      // Ignore "already exists" errors for tables/indexes
      if (!error.message.includes('already exists')) {
        console.error('Error initializing database:', error);
      } else {
        console.log('Database schema already exists');
        // Still run migrations in case columns are missing
        try {
          await this.runMigrations();
        } catch (migrationError) {
          console.error('Error running migrations:', migrationError);
        }
        this.ready = true;
      }
    }
  }

  close() {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) {
          reject(err);
        } else {
          console.log('Database connection closed');
          resolve();
        }
      });
    });
  }

  async waitForReady() {
    if (this.ready) return;
    if (this.initPromise) await this.initPromise;
  }
}

const defaultDb = new Database();

export { Database };
export default defaultDb;

