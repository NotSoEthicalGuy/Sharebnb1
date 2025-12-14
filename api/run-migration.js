const pool = require('./db');
const fs = require('fs');

async function runMigration() {
  try {
    console.log('Running ban fields migration...');

    const migrationSQL = fs.readFileSync('./migrations/add_ban_fields_to_users.sql', 'utf8');

    const statements = migrationSQL.split(';').filter(stmt => stmt.trim().length > 0);

    for (const statement of statements) {
      if (statement.trim()) {
        console.log('Executing:', statement.trim().substring(0, 50) + '...');
        await pool.query(statement);
      }
    }

    console.log('Migration completed successfully!');

    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'users' AND column_name IN ('is_banned', 'ban_reason', 'banned_at')
      ORDER BY ordinal_position
    `);

    console.log('New ban columns:');
    result.rows.forEach(row => {
      console.log(`  ${row.column_name}: ${row.data_type} (${row.is_nullable}) default: ${row.column_default}`);
    });

    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
