const pool = require('./db');
const fs = require('fs');

async function runMigration() {
  try {
    console.log('Running chat tables migration...');

    const migrationSQL = fs.readFileSync('./migrations/add_chat_tables.sql', 'utf8');

    const statements = migrationSQL.split(';').filter(stmt => stmt.trim().length > 0);

    for (const statement of statements) {
      if (statement.trim()) {
        console.log('Executing:', statement.trim().substring(0, 50) + '...');
        await pool.query(statement);
      }
    }

    console.log('Chat migration completed successfully!');

    // Check the new tables
    const tables = ['conversations', 'messages'];
    for (const table of tables) {
      const result = await pool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = $1
        ORDER BY ordinal_position
      `, [table]);

      console.log(`📋 ${table} table structure:`);
      result.rows.forEach(row => {
        console.log(`  - ${row.column_name}: ${row.data_type} (${row.is_nullable})`);
      });
    }

    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
