import { Database } from '../database/db.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function migrate() {
  const db = new Database(join(__dirname, '..', 'database', 'health_wallet.db'));
  
  try {
    console.log('Running database migrations...');
    
    // Wait for database to be ready
    await db.waitForReady();
    
    // Check if extracted_text column exists
    const hasExtractedText = await db.checkColumnExists('reports', 'extracted_text');
    console.log(`extracted_text column exists: ${hasExtractedText}`);
    
    if (!hasExtractedText) {
      console.log('Adding extracted_text column...');
      await db.run('ALTER TABLE reports ADD COLUMN extracted_text TEXT');
      console.log('✓ Added extracted_text column');
    }
    
    // Check if parsed column exists
    const hasParsed = await db.checkColumnExists('reports', 'parsed');
    console.log(`parsed column exists: ${hasParsed}`);
    
    if (!hasParsed) {
      console.log('Adding parsed column...');
      await db.run('ALTER TABLE reports ADD COLUMN parsed BOOLEAN DEFAULT 0');
      console.log('✓ Added parsed column');
    }
    
    console.log('Migration completed successfully!');
    
    // Verify columns exist
    const columns = await db.all('PRAGMA table_info(reports)');
    console.log('\nReports table columns:');
    columns.forEach(col => {
      console.log(`  - ${col.name} (${col.type})`);
    });
    
    await db.close();
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    await db.close();
    process.exit(1);
  }
}

migrate();

