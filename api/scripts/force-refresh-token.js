// Script to help debug and force token refresh
// This creates a new JWT token with the current role from database
// Usage: node scripts/force-refresh-token.js <email>

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const pool = require('../db');

async function forceRefreshToken() {
  try {
    const email = process.argv[2];

    if (!email) {
      console.error('Usage: node scripts/force-refresh-token.js <email>');
      process.exit(1);
    }

    const user = await User.findByEmail(email);
    
    if (!user) {
      console.log(`❌ User with email ${email} not found`);
      process.exit(1);
    }

    const userRole = user.role || 'user';
    const jwtSecret = process.env.JWT_SECRET || 'fasefraw4r5r3wq45wdfgw34twdfg';

    // Create a new JWT token with current role
    const token = jwt.sign({
      email: user.email,
      id: user.id,
      name: user.name,
      role: userRole
    }, jwtSecret, { expiresIn: '7d' });

    console.log('\n📋 User Details:');
    console.log('================');
    console.log(`ID: ${user.id}`);
    console.log(`Name: ${user.name}`);
    console.log(`Email: ${user.email}`);
    console.log(`Role in Database: ${userRole}`);
    console.log(`\n✅ New JWT Token created with role: ${userRole}`);
    console.log(`\n💡 To use this token:`);
    console.log(`   1. Open browser DevTools (F12)`);
    console.log(`   2. Go to Application/Storage tab`);
    console.log(`   3. Find Cookies → http://localhost:4000`);
    console.log(`   4. Edit the 'token' cookie value with the token below`);
    console.log(`   5. Refresh the page`);
    console.log(`\n   OR simply log out and log back in (recommended)`);
    console.log(`\n🔑 Token (for manual testing):`);
    console.log(token.substring(0, 50) + '...');
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error('\nFull error:', error);
    process.exit(1);
  }
}

forceRefreshToken();
