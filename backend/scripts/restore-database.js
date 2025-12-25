// Database restore script
import { copyFileSync, existsSync, readdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DB_PATH = join(__dirname, '../health_wallet.db');
const BACKUP_DIR = join(__dirname, '../backups');

function listBackups() {
  if (!existsSync(BACKUP_DIR)) {
    console.log('❌ No backups directory found');
    return [];
  }

  const backups = readdirSync(BACKUP_DIR)
    .filter(file => file.endsWith('.db'))
    .map(file => ({
      name: file,
      path: join(BACKUP_DIR, file),
      time: file.match(/\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}/)?.[0] || 'unknown'
    }))
    .sort((a, b) => b.time.localeCompare(a.time));

  return backups;
}

function restoreBackup(backupPath) {
  try {
    if (!existsSync(backupPath)) {
      console.error('❌ Backup file not found:', backupPath);
      return false;
    }

    // Create backup of current database if it exists
    if (existsSync(DB_PATH)) {
      const currentBackup = join(BACKUP_DIR, `health_wallet_pre_restore_${Date.now()}.db`);
      copyFileSync(DB_PATH, currentBackup);
      console.log('✅ Current database backed up before restore');
    }

    // Restore from backup
    copyFileSync(backupPath, DB_PATH);
    console.log('✅ Database restored successfully!');
    console.log(`   Restored from: ${backupPath}`);
    return true;
  } catch (error) {
    console.error('❌ Restore failed:', error.message);
    return false;
  }
}

// Main execution
const backups = listBackups();

if (backups.length === 0) {
  console.log('❌ No backups found');
  process.exit(1);
}

console.log('📋 Available backups:');
backups.forEach((backup, index) => {
  console.log(`   ${index + 1}. ${backup.name} (${backup.time})`);
});

// Use the most recent backup
const latestBackup = backups[0];
console.log(`\n🔄 Restoring from latest backup: ${latestBackup.name}`);

if (restoreBackup(latestBackup.path)) {
  console.log('\n✅ Restore completed successfully!');
} else {
  console.log('\n❌ Restore failed!');
  process.exit(1);
}

