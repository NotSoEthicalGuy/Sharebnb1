// Script to create an admin user
// Usage: node scripts/create-admin.js <email> <password> <name>

const bcrypt = require('bcrypt');
const User = require('../models/User');
const pool = require('../db');
const fs = require('fs');
const path = require('path');

async function ensureRoleColumn() {
  try {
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
        ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user' 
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
      console.log('✅ Role column already exists');
    }
  } catch (error) {
    console.error('❌ Error ensuring role column:', error);
    throw error;
  }
}

async function createAdmin() {
  try {
    const email = process.argv[2];
    const password = process.argv[3];
    const name = process.argv[4] || 'Admin User';

    if (!email || !password) {
      console.error('Usage: node scripts/create-admin.js <email> <password> [name]');
      process.exit(1);
    }

    // First, ensure the role column exists
    await ensureRoleColumn();

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      // Update existing user to admin
      const bcryptSalt = bcrypt.genSaltSync(10);
      const hashedPassword = bcrypt.hashSync(password, bcryptSalt);
      
      await pool.query(
        'UPDATE users SET role = $1, password_hash = $2, updated_at = NOW() WHERE email = $3 RETURNING id, name, email, role',
        ['admin', hashedPassword, email]
      );
      
      // Verify the update
      const updatedUser = await User.findByEmail(email);
      console.log(`\n✅ User ${email} has been updated to admin role`);
      console.log(`   User ID: ${updatedUser.id}`);
      console.log(`   Name: ${updatedUser.name}`);
      console.log(`   Role: ${updatedUser.role}`);
      console.log(`\n💡 Please log out and log back in for changes to take effect.`);
    } else {
      // Create new admin user
      const bcryptSalt = bcrypt.genSaltSync(10);
      const hashedPassword = bcrypt.hashSync(password, bcryptSalt);
      
      const newUser = await User.create({
        name,
        email,
        password: hashedPassword,
        role: 'admin',
        is_host: true,
      });
      
      console.log(`\n✅ Admin user created successfully!`);
      console.log(`   User ID: ${newUser.id}`);
      console.log(`   Name: ${newUser.name}`);
      console.log(`   Email: ${newUser.email}`);
      console.log(`   Role: ${newUser.role}`);
      console.log(`\n💡 You can now log in with this account.`);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error creating admin:', error.message);
    if (error.message && error.message.includes('column') && error.message.includes('role')) {
      console.error('\n⚠️  The role column does not exist in the database!');
      console.error('   Please run the migration first:');
      console.error('   psql -U your_username -d sharebnb -f migrations/add_role_to_users.sql');
      console.error('\n   Or the script will try to add it automatically on next run.');
    }
    console.error('\nFull error:', error);
    process.exit(1);
  }
}

createAdmin();
