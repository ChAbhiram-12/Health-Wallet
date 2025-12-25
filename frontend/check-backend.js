// Quick script to check if backend is accessible
const API_URL = 'http://localhost:3001';

async function checkBackend() {
  console.log('🔍 Checking backend connection...\n');
  
  try {
    const response = await fetch(`${API_URL}/health`);
    const data = await response.json();
    
    if (data.status === 'ok') {
      console.log('✅ Backend is running and accessible!');
      console.log(`   URL: ${API_URL}`);
      console.log(`   Status: ${data.message}\n`);
      
      // Test auth endpoint
      console.log('🧪 Testing auth endpoint...');
      try {
        const testRes = await fetch(`${API_URL}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'test@test.com', password: 'test' }),
        });
        
        if (testRes.status === 401 || testRes.status === 400) {
          console.log('✅ Auth endpoint is responding (401/400 is expected for invalid credentials)');
        } else {
          console.log(`⚠️  Unexpected status: ${testRes.status}`);
        }
      } catch (e) {
        console.log('❌ Auth endpoint error:', e.message);
      }
      
      console.log('\n✅ Backend is ready! You can now use the frontend.');
    } else {
      console.log('⚠️  Backend responded but with unexpected status');
    }
  } catch (error) {
    console.log('❌ Cannot connect to backend!');
    console.log(`   Error: ${error.message}\n`);
    console.log('💡 Solutions:');
    console.log('   1. Make sure backend is running: cd backend && npm start');
    console.log('   2. Check if port 3001 is available');
    console.log('   3. Check firewall settings');
    console.log(`   4. Verify backend URL: ${API_URL}`);
  }
}

checkBackend();

