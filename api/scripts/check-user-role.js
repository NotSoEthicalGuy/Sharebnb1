// Script to check a user's role in the database
// Usage: node scripts/check-user-role.js <email>

const User = require('../models/User');

async function checkUserRole() {
  try {
    const email = process.argv[2];

    if (!email) {
      console.error('Usage: node scripts/check-user-role.js <email>');
      process.exit(1);
    }

    const user = await User.findByEmail(email);
    
    if (!user) {
      console.log(`❌ User with email ${email} not found`);
      process.exit(1);
    }

    console.log('\n📋 User Details:');
    console.log('================');
    console.log(`ID: ${user.id}`);
    console.log(`Name: ${user.name}`);
    console.log(`Email: ${user.email}`);
    console.log(`Role: ${user.role || 'NOT SET (defaults to user)'}`);
    console.log(`Is Host: ${user.is_host}`);
    console.log(`Is Verified: ${user.is_verified}`);
    console.log(`Created: ${user.created_at}`);
    
    if (!user.role) {
      console.log('\n⚠️  WARNING: Role column might not exist in database!');
      console.log('   Run the migration: psql -U your_username -d sharebnb -f migrations/add_role_to_users.sql');
    } else if (user.role !== 'admin') {
      console.log(`\n⚠️  User role is "${user.role}", not "admin"`);
      console.log('   To make this user an admin, run:');
      console.log(`   node scripts/create-admin.js ${email} <password> "${user.name}"`);
    } else {
      console.log('\n✅ User is an admin!');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error checking user:', error);
    if (error.message && error.message.includes('column') && error.message.includes('role')) {
      console.error('\n⚠️  The role column does not exist in the database!');
      console.error('   Please run the migration first:');
      console.error('   psql -U your_username -d sharebnb -f migrations/add_role_to_users.sql');
    }
    process.exit(1);
  }
}

checkUserRole();
