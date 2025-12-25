// Quick test script to verify login works
import fetch from 'node-fetch';

const API_URL = 'http://localhost:3001/api';

async function testLogin() {
  console.log('🧪 Testing Login Functionality...\n');

  try {
    // Test 1: Health check
    console.log('1. Testing server health...');
    const healthRes = await fetch('http://localhost:3001/health');
    if (healthRes.ok) {
      console.log('✅ Server is running');
    } else {
      console.log('❌ Server is not responding');
      return;
    }

    // Test 2: Register a test user
    console.log('\n2. Testing user registration...');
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

    const registerData = await registerRes.json();
    
    if (registerRes.ok) {
      console.log('✅ Registration successful');
      console.log(`   User ID: ${registerData.user.id}`);
      console.log(`   Token: ${registerData.token?.substring(0, 20)}...`);
      
      // Test 3: Login with the same credentials
      console.log('\n3. Testing login...');
      const loginRes = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          password: 'test123456',
        }),
      });

      const loginData = await loginRes.json();
      
      if (loginRes.ok) {
        console.log('✅ Login successful');
        console.log(`   User ID: ${loginData.user.id}`);
        console.log(`   Token: ${loginData.token?.substring(0, 20)}...`);
        
        // Test 4: Get profile with token
        console.log('\n4. Testing authenticated request...');
        const profileRes = await fetch(`${API_URL}/auth/me`, {
          headers: { 'Authorization': `Bearer ${loginData.token}` },
        });

        const profileData = await profileRes.json();
        if (profileRes.ok) {
          console.log('✅ Authenticated request successful');
          console.log(`   Profile: ${profileData.user.email}`);
        } else {
          console.log('❌ Authenticated request failed:', profileData);
        }
      } else {
        console.log('❌ Login failed:', loginData);
      }
    } else {
      if (registerData.error?.includes('already registered')) {
        console.log('ℹ️  User already exists, testing login instead...');
        
        const loginRes = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: testEmail,
            password: 'test123456',
          }),
        });

        const loginData = await loginRes.json();
        if (loginRes.ok) {
          console.log('✅ Login successful');
        } else {
          console.log('❌ Login failed:', loginData);
        }
      } else {
        console.log('❌ Registration failed:', registerData);
      }
    }

    console.log('\n✅ Login functionality test complete!');
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n💡 Make sure:');
    console.log('   1. Backend server is running: npm start');
    console.log('   2. Server is on port 3001');
    console.log('   3. Database is initialized');
  }
}

testLogin();

