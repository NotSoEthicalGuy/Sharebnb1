// Script to fix admin role for an existing user
// This will ensure the role column exists and set the user to admin
// Usage: node scripts/fix-admin-role.js <email>

const pool = require('../db');
const User = require('../models/User');

async function fixAdminRole() {
  try {
    const email = process.argv[2];

    if (!email) {
      console.error('Usage: node scripts/fix-admin-role.js <email>');
      process.exit(1);
    }

    console.log('🔍 Checking database for role column...');
    
    // Check if role column exists
    const checkColumn = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'role'
    `);
    
    if (checkColumn.rows.length === 0) {
      console.log('⚠️  Role column does not exist. Adding it now...');
      
      // Add role column
      await pool.query(`
        ALTER TABLE users 
        ADD COLUMN role VARCHAR(20) DEFAULT 'user' 
        CHECK (role IN ('user', 'admin'))
      `);
      
      // Create index
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_users_role ON users(role)
      `);
      
      // Update existing users to have 'user' role explicitly
      await pool.query(`
        UPDATE users SET role = 'user' WHERE role IS NULL
      `);
      
      console.log('✅ Role column added successfully');
    } else {
      console.log('✅ Role column exists');
    }

    // Find the user
    const user = await User.findByEmail(email);
    
    if (!user) {
      console.log(`❌ User with email ${email} not found`);
      process.exit(1);
    }

    console.log(`\n📋 Current user details:`);
    console.log(`   ID: ${user.id}`);
    console.log(`   Name: ${user.name}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Current Role: ${user.role || 'NOT SET'}`);
    console.log(`   Is Host: ${user.is_host}`);

    // Update user to admin
    await pool.query(
      'UPDATE users SET role = $1, updated_at = NOW() WHERE email = $2',
      ['admin', email]
    );

    // Verify the update
    const updatedUser = await User.findByEmail(email);
    
    console.log(`\n✅ User role updated successfully!`);
    console.log(`   New Role: ${updatedUser.role}`);
    console.log(`\n💡 IMPORTANT: Please log out and log back in for changes to take effect.`);
    console.log(`   The JWT token needs to be refreshed to include the new role.`);
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error fixing admin role:', error.message);
    if (error.message && error.message.includes('column') && error.message.includes('role')) {
      console.error('\n⚠️  The role column does not exist in the database!');
      console.error('   Please run the migration first:');
      console.error('   psql -U your_username -d sharebnb -f migrations/add_role_to_users.sql');
    }
    console.error('\nFull error:', error);
    process.exit(1);
  }
}

fixAdminRole();
