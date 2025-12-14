const pool = require('../db');

class User {
  static async create(userData) {
    const { name, email, password, phone, bio, is_host, role } = userData;
    console.log('User.create called with:', { name, email, password: password ? '***' : 'undefined', is_host, role });
    
    const query = `
      INSERT INTO users (name, email, password_hash, phone, bio, is_host, role, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
      RETURNING id, name, email, phone, bio, is_host, is_verified, role, created_at
    `;
    const values = [name, email, password, phone || null, bio || null, is_host || false, role || 'user'];
    
    try {
      const result = await pool.query(query, values);
      console.log('User created in database:', result.rows[0]);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in User.create:', error);
      throw error;
    }
  }

  static async findByEmail(email) {
    try {
      const query = 'SELECT * FROM users WHERE email = $1';
      const result = await pool.query(query, [email]);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in User.findByEmail:', error);
      throw error;
    }
  }

  static async findById(id) {
    const query = 'SELECT * FROM users WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async getAll() {
    const query = 'SELECT id, name, email, role, is_host, is_verified, created_at FROM users ORDER BY created_at DESC';
    const result = await pool.query(query);
    return result.rows;
  }

  static async update(id, userData) {
    const { name, email, phone, bio, is_host, role, is_verified } = userData;
    
    // Build dynamic query based on provided fields
    const fields = [];
    const values = [];
    let paramCount = 1;
    
    if (name !== undefined) {
      fields.push(`name = $${paramCount}`);
      values.push(name);
      paramCount++;
    }
    
    if (email !== undefined) {
      fields.push(`email = $${paramCount}`);
      values.push(email);
      paramCount++;
    }
    
    if (phone !== undefined) {
      fields.push(`phone = $${paramCount}`);
      values.push(phone);
      paramCount++;
    }
    
    if (bio !== undefined) {
      fields.push(`bio = $${paramCount}`);
      values.push(bio);
      paramCount++;
    }
    
    if (is_host !== undefined) {
      fields.push(`is_host = $${paramCount}`);
      values.push(is_host);
      paramCount++;
    }
    
    if (role !== undefined) {
      fields.push(`role = $${paramCount}`);
      values.push(role);
      paramCount++;
    }
    
    if (is_verified !== undefined) {
      fields.push(`is_verified = $${paramCount}`);
      values.push(is_verified);
      paramCount++;
    }
    
    if (fields.length === 0) {
      throw new Error('No fields to update');
    }
    
    fields.push(`updated_at = NOW()`);
    values.push(id);
    
    const query = `
      UPDATE users 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, name, email, phone, bio, is_host, is_verified, role, updated_at
    `;
    
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM users WHERE id = $1 RETURNING id';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }
}

module.exports = User;