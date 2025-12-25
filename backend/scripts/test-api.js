// Simple script to test API endpoints
import fetch from 'node-fetch';

const API_URL = 'http://localhost:3001/api';

async function testAPI() {
  console.log('🧪 Testing Health Wallet API...\n');

  try {
    // Test health endpoint
    console.log('1. Testing health endpoint...');
    const healthRes = await fetch(`${API_URL.replace('/api', '')}/health`);
    const healthData = await healthRes.json();
    console.log('✅ Health check:', healthData);
    console.log('');

    // Test registration
    console.log('2. Testing user registration...');
    const registerRes = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@example.com',
        password: 'test123456',
        fullName: 'Test User',
      }),
    });
    const registerData = await registerRes.json();
    
    if (registerRes.ok) {
      console.log('✅ Registration successful');
      console.log('User:', registerData.user);
      console.log('Token:', registerData.token?.substring(0, 20) + '...');
      
      // Test login
      console.log('\n3. Testing login...');
      const loginRes = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'test123456',
        }),
      });
      const loginData = await loginRes.json();
      
      if (loginRes.ok) {
        console.log('✅ Login successful');
        const token = loginData.token;
        
        // Test getting profile
        console.log('\n4. Testing get profile...');
        const profileRes = await fetch(`${API_URL}/auth/me`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        const profileData = await profileRes.json();
        console.log('✅ Profile retrieved:', profileData.user);
        
        // Test creating vital
        console.log('\n5. Testing create vital...');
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
          }),
        });
        const vitalData = await vitalRes.json();
        console.log('✅ Vital created:', vitalData.vital);
        
        // Test getting vitals
        console.log('\n6. Testing get vitals...');
        const vitalsRes = await fetch(`${API_URL}/vitals`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        const vitalsData = await vitalsRes.json();
        console.log('✅ Vitals retrieved:', vitalsData.vitals.length, 'entries');
        
        console.log('\n✅ All tests passed!');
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
            email: 'test@example.com',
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
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\nMake sure the server is running: npm start');
  }
}

testAPI();

