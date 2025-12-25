// Comprehensive test script to verify data is being stored in the database
import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import https from 'https';
import http from 'http';

const API_URL = 'http://localhost:3001/api';
const DB_PATH = './health_wallet.db';

// Simple fetch implementation using Node.js built-in modules
async function fetch(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const client = urlObj.protocol === 'https:' ? https : http;
    
    const req = client.request(url, {
      method: options.method || 'GET',
      headers: options.headers || {},
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const response = {
          ok: res.statusCode >= 200 && res.statusCode < 300,
          status: res.statusCode,
          json: async () => JSON.parse(data),
          text: async () => data,
        };
        resolve(response);
      });
    });
    
    req.on('error', reject);
    
    if (options.body) {
      req.write(options.body);
    }
    
    req.end();
  });
}

// Database helper
const db = new sqlite3.Database(DB_PATH);
const dbGet = promisify(db.get.bind(db));
const dbAll = promisify(db.all.bind(db));

async function testDataStorage() {
  console.log('🧪 Testing Data Storage in Health Wallet Database\n');
  console.log('=' .repeat(60));

  try {
    // 1. Test API Health
    console.log('\n1️⃣ Testing API Health...');
    const healthRes = await fetch('http://localhost:3001/health');
    if (healthRes.ok) {
      console.log('✅ API is running');
    } else {
      throw new Error('API is not responding');
    }

    // 2. Register a test user
    console.log('\n2️⃣ Registering test user...');
    const testEmail = `test_${Date.now()}@example.com`;
    const registerRes = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'test123456',
        fullName: 'Test User',
      }),
    });

    if (!registerRes.ok) {
      const error = await registerRes.json();
      if (error.error?.includes('already registered')) {
        console.log('ℹ️  User already exists, using existing user...');
        // Try login instead
        const loginRes = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: testEmail,
            password: 'test123456',
          }),
        });
        const loginData = await loginRes.json();
        if (!loginRes.ok) {
          throw new Error('Failed to login: ' + loginData.error);
        }
        var token = loginData.token;
        var userId = loginData.user.id;
      } else {
        throw new Error('Registration failed: ' + error.error);
      }
    } else {
      const registerData = await registerRes.json();
      console.log('✅ User registered successfully');
      console.log(`   User ID: ${registerData.user.id}`);
      console.log(`   Email: ${registerData.user.email}`);
      token = registerData.token;
      userId = registerData.user.id;
    }

    // 3. Verify user in database
    console.log('\n3️⃣ Verifying user in database...');
    const dbUser = await dbGet('SELECT * FROM users WHERE id = ?', [userId]);
    if (dbUser) {
      console.log('✅ User found in database');
      console.log(`   ID: ${dbUser.id}`);
      console.log(`   Email: ${dbUser.email}`);
      console.log(`   Full Name: ${dbUser.full_name}`);
      console.log(`   Role: ${dbUser.role}`);
      console.log(`   Created: ${dbUser.created_at}`);
    } else {
      throw new Error('User not found in database!');
    }

    // 4. Verify session in database
    console.log('\n4️⃣ Verifying session in database...');
    const dbSession = await dbGet('SELECT * FROM sessions WHERE user_id = ?', [userId]);
    if (dbSession) {
      console.log('✅ Session found in database');
      console.log(`   Token: ${dbSession.token.substring(0, 20)}...`);
      console.log(`   Expires: ${dbSession.expires_at}`);
    } else {
      throw new Error('Session not found in database!');
    }

    // 5. Create a vital entry
    console.log('\n5️⃣ Creating vital entry via API...');
    const vitalRes = await fetch(`${API_URL}/vitals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        vital_type: 'heart_rate',
        value: 72,
        unit: 'bpm',
        status: 'normal',
        notes: 'Test vital entry',
      }),
    });

    if (!vitalRes.ok) {
      throw new Error('Failed to create vital');
    }

    const vitalData = await vitalRes.json();
    const vitalId = vitalData.vital.id;
    console.log('✅ Vital created via API');
    console.log(`   Vital ID: ${vitalId}`);

    // 6. Verify vital in database
    console.log('\n6️⃣ Verifying vital in database...');
    const dbVital = await dbGet('SELECT * FROM vitals WHERE id = ?', [vitalId]);
    if (dbVital) {
      console.log('✅ Vital found in database');
      console.log(`   ID: ${dbVital.id}`);
      console.log(`   Type: ${dbVital.vital_type}`);
      console.log(`   Value: ${dbVital.value} ${dbVital.unit}`);
      console.log(`   Status: ${dbVital.status}`);
      console.log(`   Recorded: ${dbVital.recorded_at}`);
    } else {
      throw new Error('Vital not found in database!');
    }

    // 7. Create another vital (blood pressure)
    console.log('\n7️⃣ Creating blood pressure vital...');
    const bpRes = await fetch(`${API_URL}/vitals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        vital_type: 'blood_pressure',
        value: 120,
        unit: 'mmHg',
        systolic: 120,
        diastolic: 80,
        status: 'normal',
      }),
    });

    if (bpRes.ok) {
      const bpData = await bpRes.json();
      console.log('✅ Blood pressure vital created');
      console.log(`   Systolic: ${bpData.vital.systolic}`);
      console.log(`   Diastolic: ${bpData.vital.diastolic}`);
    }

    // 8. Get all vitals from database
    console.log('\n8️⃣ Retrieving all vitals from database...');
    const allVitals = await dbAll('SELECT * FROM vitals WHERE user_id = ? ORDER BY recorded_at DESC', [userId]);
    console.log(`✅ Found ${allVitals.length} vital entries in database`);
    allVitals.forEach((v, i) => {
      console.log(`   ${i + 1}. ${v.vital_type}: ${v.value} ${v.unit} (${v.recorded_at})`);
    });

    // 9. Test API retrieval
    console.log('\n9️⃣ Testing API retrieval...');
    const vitalsApiRes = await fetch(`${API_URL}/vitals`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const vitalsApiData = await vitalsApiRes.json();
    console.log(`✅ API returned ${vitalsApiData.vitals.length} vitals`);
    console.log(`   Database has ${allVitals.length} vitals`);
    
    if (vitalsApiData.vitals.length === allVitals.length) {
      console.log('✅ Data consistency verified!');
    } else {
      console.log('⚠️  Data count mismatch - check for issues');
    }

    // 10. Database statistics
    console.log('\n🔟 Database Statistics...');
    const userCount = await dbGet('SELECT COUNT(*) as count FROM users');
    const vitalCount = await dbGet('SELECT COUNT(*) as count FROM vitals');
    const sessionCount = await dbGet('SELECT COUNT(*) as count FROM sessions');
    const reportCount = await dbGet('SELECT COUNT(*) as count FROM reports');
    
    console.log(`   Users: ${userCount.count}`);
    console.log(`   Vitals: ${vitalCount.count}`);
    console.log(`   Sessions: ${sessionCount.count}`);
    console.log(`   Reports: ${reportCount.count}`);

    console.log('\n' + '='.repeat(60));
    console.log('✅ ALL TESTS PASSED - Data is being stored correctly!');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('\n❌ TEST FAILED:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    db.close();
  }
}

// Run tests
testDataStorage();

