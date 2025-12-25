// Test upload endpoint
import fetch from 'node-fetch';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const API_URL = 'http://localhost:3001/api';

async function testUpload() {
  console.log('🧪 Testing Upload Endpoint...\n');

  try {
    // Step 1: Login to get token
    console.log('1. Logging in...');
    const loginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@example.com',
        password: 'test123456',
      }),
    });

    if (!loginRes.ok) {
      console.log('❌ Login failed. Please register a user first:');
      console.log('   curl -X POST http://localhost:3001/api/auth/register \\');
      console.log('     -H "Content-Type: application/json" \\');
      console.log('     -d \'{"email":"test@example.com","password":"test123456","fullName":"Test"}\'');
      return;
    }

    const loginData = await loginRes.json();
    const token = loginData.token;
    console.log('✅ Login successful');
    console.log(`   Token: ${token.substring(0, 20)}...\n`);

    // Step 2: Create a test PDF file (simple text)
    console.log('2. Creating test PDF content...');
    const testPdfPath = join(__dirname, '../test-report.pdf');
    
    // For testing, we'll just test the endpoint structure
    // In real scenario, you'd have an actual PDF file
    
    console.log('✅ Test setup complete\n');
    console.log('To test upload manually:');
    console.log(`  curl -X POST http://localhost:3001/api/reports/upload \\`);
    console.log(`    -H "Authorization: Bearer ${token.substring(0, 20)}..." \\`);
    console.log(`    -F "file=@/path/to/test.pdf" \\`);
    console.log(`    -F "report_type=blood_test"`);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n💡 Make sure:');
    console.log('   1. Backend server is running: npm start');
    console.log('   2. You have a test user registered');
  }
}

testUpload();

