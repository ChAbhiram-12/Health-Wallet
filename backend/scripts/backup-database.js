// Database backup script
import { copyFileSync, existsSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DB_PATH = join(__dirname, '../health_wallet.db');
const BACKUP_DIR = join(__dirname, '../backups');

// Create backups directory if it doesn't exist
if (!existsSync(BACKUP_DIR)) {
  mkdirSync(BACKUP_DIR, { recursive: true });
}

// Generate backup filename with timestamp
const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0] + '_' + 
                  new Date().toTimeString().split(' ')[0].replace(/:/g, '-');
const backupPath = join(BACKUP_DIR, `health_wallet_backup_${timestamp}.db`);

try {
  if (!existsSync(DB_PATH)) {
    console.error('❌ Database file not found:', DB_PATH);
    process.exit(1);
  }

  copyFileSync(DB_PATH, backupPath);
  console.log('✅ Database backup created successfully!');
  console.log(`   Source: ${DB_PATH}`);
  console.log(`   Backup: ${backupPath}`);
  
  // Get file size
  const { statSync } = await import('fs');
  const stats = statSync(backupPath);
  const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
  console.log(`   Size: ${sizeMB} MB`);
  
} catch (error) {
  console.error('❌ Backup failed:', error.message);
  process.exit(1);
}

