// Database statistics script
import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import { statSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DB_PATH = join(__dirname, '../health_wallet.db');

const db = new sqlite3.Database(DB_PATH);
const dbGet = promisify(db.get.bind(db));
const dbAll = promisify(db.all.bind(db));

async function showStats() {
  console.log('📊 Health Wallet Database Statistics\n');
  console.log('='.repeat(60));

  try {
    // Database file info
    const stats = statSync(DB_PATH);
    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`\n📁 Database File:`);
    console.log(`   Path: ${DB_PATH}`);
    console.log(`   Size: ${sizeMB} MB`);
    console.log(`   Last Modified: ${stats.mtime.toLocaleString()}`);

    // Table counts
    console.log(`\n📋 Table Statistics:`);
    
    const userCount = await dbGet('SELECT COUNT(*) as count FROM users');
    console.log(`   Users: ${userCount.count}`);

    const sessionCount = await dbGet('SELECT COUNT(*) as count FROM sessions');
    console.log(`   Active Sessions: ${sessionCount.count}`);

    const vitalCount = await dbGet('SELECT COUNT(*) as count FROM vitals');
    console.log(`   Vitals: ${vitalCount.count}`);

    const reportCount = await dbGet('SELECT COUNT(*) as count FROM reports');
    console.log(`   Reports: ${reportCount.count}`);

    // Vitals breakdown
    if (vitalCount.count > 0) {
      console.log(`\n💓 Vitals Breakdown:`);
      const vitalsByType = await dbAll(`
        SELECT vital_type, COUNT(*) as count 
        FROM vitals 
        GROUP BY vital_type 
        ORDER BY count DESC
      `);
      vitalsByType.forEach(v => {
        console.log(`   ${v.vital_type}: ${v.count}`);
      });
    }

    // Reports breakdown
    if (reportCount.count > 0) {
      console.log(`\n📄 Reports Breakdown:`);
      const reportsByType = await dbAll(`
        SELECT report_type, COUNT(*) as count 
        FROM reports 
        WHERE report_type IS NOT NULL
        GROUP BY report_type 
        ORDER BY count DESC
      `);
      reportsByType.forEach(r => {
        console.log(`   ${r.report_type || 'Uncategorized'}: ${r.count}`);
      });
    }

    // Recent activity
    console.log(`\n🕐 Recent Activity:`);
    
    const recentVitals = await dbGet(`
      SELECT recorded_at 
      FROM vitals 
      ORDER BY recorded_at DESC 
      LIMIT 1
    `);
    if (recentVitals) {
      console.log(`   Last Vital Entry: ${recentVitals.recorded_at}`);
    }

    const recentReport = await dbGet(`
      SELECT uploaded_at 
      FROM reports 
      ORDER BY uploaded_at DESC 
      LIMIT 1
    `);
    if (recentReport) {
      console.log(`   Last Report Upload: ${recentReport.uploaded_at}`);
    }

    // Database integrity
    console.log(`\n🔍 Database Integrity:`);
    const integrity = await dbGet('PRAGMA integrity_check');
    if (integrity.integrity_check === 'ok') {
      console.log(`   ✅ Integrity Check: OK`);
    } else {
      console.log(`   ❌ Integrity Check: ${integrity.integrity_check}`);
    }

    // Database version
    const version = await dbGet('SELECT sqlite_version() as version');
    console.log(`   SQLite Version: ${version.version}`);

    console.log('\n' + '='.repeat(60));

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    db.close();
  }
}

showStats();

