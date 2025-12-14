import { Injectable, Inject, ConflictException, NotFoundException, ForbiddenException, forwardRef } from '@nestjs/common';
import { Pool } from 'pg';
import { AuthService } from '../auth/auth.service';
import { PropertiesService } from '../properties/properties.service';

@Injectable()
export class UsersService {
  constructor(
    @Inject('DATABASE_POOL') private pool: Pool,
    @Inject(forwardRef(() => AuthService))
    private authService: AuthService,
    @Inject(forwardRef(() => PropertiesService))
    private propertiesService: PropertiesService,
  ) {}

  async create(userData: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    bio?: string;
    is_host?: boolean;
  }) {
    const { name, email, password, phone, bio, is_host } = userData;

    // Check if email already exists
    const existingUser = await this.findByEmail(email);
    if (existingUser) {
      throw new ConflictException('User already exists with this email');
    }

    // Hash password
    const hashedPassword = await this.authService.hashPassword(password);

    const query = `
      INSERT INTO users (name, email, password_hash, phone, bio, is_host, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW())
      RETURNING id, name, email, phone, bio, is_host, is_verified, created_at
    `;
    const values = [name, email, hashedPassword, phone || null, bio || null, is_host || false];

    const result = await this.pool.query(query, values);
    return result.rows[0];
  }

  async findByEmail(email: string) {
    const query = 'SELECT * FROM users WHERE email = $1';
    const result = await this.pool.query(query, [email]);
    return result.rows[0];
  }

  async findById(id: number) {
    const query = 'SELECT * FROM users WHERE id = $1';
    const result = await this.pool.query(query, [id]);
    return result.rows[0];
  }

  async update(id: number, userData: {
    name?: string;
    email?: string;
    phone?: string;
    bio?: string;
    is_host?: boolean;
    avatar?: string;
    is_verified?: boolean;
  }) {
    const { name, email, phone, bio, is_host, avatar, is_verified } = userData;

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

    if (avatar !== undefined) {
      fields.push(`avatar = $${paramCount}`);
      values.push(avatar);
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
      RETURNING id, name, email, phone, bio, is_host, is_verified, avatar, updated_at
    `;

    const result = await this.pool.query(query, values);
    if (result.rows.length === 0) {
      throw new NotFoundException('User not found');
    }
    return result.rows[0];
  }

  async updatePassword(id: number, newPassword: string) {
    const hashedPassword = await this.authService.hashPassword(newPassword);
    
    const query = `
      UPDATE users 
      SET password_hash = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING id
    `;

    const result = await this.pool.query(query, [hashedPassword, id]);
    if (result.rows.length === 0) {
      throw new NotFoundException('User not found');
    }
    return true;
  }

  async getDashboardData(userId: number) {
    try {
      // Get user data
      const userQuery = 'SELECT * FROM users WHERE id = $1';
      const userResult = await this.pool.query(userQuery, [userId]);
      const userData = userResult.rows[0];

      if (!userData) {
        throw new NotFoundException('User not found');
      }

    // Get user bookings with property details
    const bookingsQuery = `
      SELECT
        b.*,
        p.title as property_title,
        p.city as property_city,
        p.price_per_night,
        p.id as property_id
      FROM bookings b
      JOIN properties p ON b.property_id = p.id
      WHERE b.guest_id = $1
      ORDER BY b.created_at DESC
      LIMIT 10
    `;
    const bookingsResult = await this.pool.query(bookingsQuery, [userId]);
    const bookings = bookingsResult.rows.map((row) => ({
      id: row.id,
      property_id: row.property_id,
      check_in: row.check_in,
      check_out: row.check_out,
      total_price: parseFloat(row.total_price),
      status: row.status,
      property: {
        id: row.property_id,
        title: row.property_title,
        city: row.property_city,
        price_per_night: parseFloat(row.price_per_night),
      },
    }));

    // Get user properties (if host)
    let properties = [];
    let totalProperties = 0;
    if (userData.is_host) {
      const propertiesQuery = `
        SELECT
          p.id, p.title, p.description, p.address, p.city, p.state, p.country,
          p.zip_code, p.latitude, p.longitude, p.price_per_night, p.max_guests,
          p.bedrooms, p.bathrooms, p.property_type, p.amenities, p.house_rules,
          p.cancellation_policy, p.owner_id, p.is_active, p.created_at, p.updated_at,
          COALESCE(AVG(r.rating), 0) as average_rating,
          COUNT(r.id) as review_count
        FROM properties p
        LEFT JOIN reviews r ON p.id = r.property_id
        WHERE p.owner_id = $1
        GROUP BY p.id, p.title, p.description, p.address, p.city, p.state, p.country,
          p.zip_code, p.latitude, p.longitude, p.price_per_night, p.max_guests,
          p.bedrooms, p.bathrooms, p.property_type, p.amenities, p.house_rules,
          p.cancellation_policy, p.owner_id, p.is_active, p.created_at, p.updated_at
        ORDER BY p.created_at DESC
        LIMIT 10
      `;
      const propertiesResult = await this.pool.query(propertiesQuery, [userId]);
      properties = await Promise.all(
        propertiesResult.rows.map(async (row) => {
          let images = [];
          try {
            if (this.propertiesService) {
              images = await this.propertiesService.getPropertyImages(row.id);
            }
          } catch (e) {
            console.warn(`Failed to fetch images for property ${row.id}:`, e.message);
            images = [];
          }
          return {
            id: row.id,
            title: row.title,
            city: row.city,
            price_per_night: parseFloat(row.price_per_night),
            average_rating: parseFloat(row.average_rating) || 0,
            images: images || [],
          };
        })
      );
      totalProperties = propertiesResult.rows.length;
    }

    // Get user reviews
    const reviewsQuery = `
      SELECT
        r.*,
        p.title as property_title,
        p.city as property_city,
        p.id as property_id
      FROM reviews r
      JOIN properties p ON r.property_id = p.id
      WHERE r.reviewer_id = $1
      ORDER BY r.created_at DESC
      LIMIT 10
    `;
    const reviewsResult = await this.pool.query(reviewsQuery, [userId]);
    const reviews = reviewsResult.rows.map((row) => ({
      id: row.id,
      property_id: row.property_id,
      rating: row.rating,
      review_text: row.review_text,
      property: {
        id: row.property_id,
        title: row.property_title,
        city: row.property_city,
      },
    }));

    // Calculate statistics
    // For bookings: if host, count bookings of their properties; if guest, count their bookings
    let totalBookings = 0;
    if (userData.is_host) {
      const bookingsStatsQuery = `
        SELECT
          COUNT(DISTINCT b.id) as total_bookings
        FROM bookings b
        JOIN properties p ON b.property_id = p.id
        WHERE p.owner_id = $1 AND b.status = 'confirmed'
      `;
      const bookingsStatsResult = await this.pool.query(bookingsStatsQuery, [userId]);
      totalBookings = parseInt(bookingsStatsResult.rows[0].total_bookings) || 0;
    } else {
      const bookingsStatsQuery = `
        SELECT
          COUNT(DISTINCT b.id) as total_bookings
        FROM bookings b
        WHERE b.guest_id = $1 AND b.status = 'confirmed'
      `;
      const bookingsStatsResult = await this.pool.query(bookingsStatsQuery, [userId]);
      totalBookings = parseInt(bookingsStatsResult.rows[0].total_bookings) || 0;
    }

    // For revenue: calculate from bookings of user's properties (host revenue)
    let totalRevenue = 0;
    if (userData.is_host) {
      const revenueQuery = `
        SELECT
          COALESCE(SUM(b.total_price), 0) as total_revenue
        FROM bookings b
        JOIN properties p ON b.property_id = p.id
        WHERE p.owner_id = $1 AND b.status = 'confirmed'
      `;
      const revenueResult = await this.pool.query(revenueQuery, [userId]);
      totalRevenue = parseFloat(revenueResult.rows[0].total_revenue) || 0;
    }

    // For average rating: calculate from reviews user received on their properties (host rating)
    let averageRating = 0;
    if (userData.is_host) {
      const ratingQuery = `
        SELECT
          COALESCE(AVG(r.rating), 0) as average_rating
        FROM reviews r
        JOIN properties p ON r.property_id = p.id
        WHERE p.owner_id = $1
      `;
      const ratingResult = await this.pool.query(ratingQuery, [userId]);
      averageRating = parseFloat(ratingResult.rows[0].average_rating) || 0;
    } else {
      // For non-hosts, calculate average rating from their reviews
      const ratingQuery = `
        SELECT
          COALESCE(AVG(rating), 0) as average_rating
        FROM reviews
        WHERE reviewer_id = $1
      `;
      const ratingResult = await this.pool.query(ratingQuery, [userId]);
      averageRating = parseFloat(ratingResult.rows[0].average_rating) || 0;
    }

      return {
        user: {
          id: userData.id,
          name: userData.name,
          email: userData.email,
          phone: userData.phone,
          bio: userData.bio,
          is_host: userData.is_host,
          is_verified: userData.is_verified,
        },
        bookings,
        properties,
        reviews,
        totalBookings,
        totalProperties,
        totalRevenue,
        averageRating,
      };
    } catch (error) {
      console.error('Error in getDashboardData:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        userId: userId
      });
      throw error;
    }
  }

  async getAll() {
    const query = 'SELECT id, name, email, phone, bio, is_host, is_verified, role, is_banned, ban_reason, banned_at, created_at, updated_at FROM users ORDER BY created_at DESC';
    const result = await this.pool.query(query);
    return result.rows;
  }

  async updateRole(id: number, role: string) {
    const query = `
      UPDATE users
      SET role = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING id, name, email, role
    `;
    const result = await this.pool.query(query, [role, id]);
    if (result.rows.length === 0) {
      throw new NotFoundException('User not found');
    }
    return result.rows[0];
  }

  async banUser(id: number, banReason: string) {
    // Check if user exists and is not an admin
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.role === 'admin') {
      throw new ForbiddenException('Cannot ban admin users');
    }

    const query = `
      UPDATE users
      SET is_banned = TRUE, ban_reason = $1, banned_at = NOW(), updated_at = NOW()
      WHERE id = $2
      RETURNING id, name, email, is_banned, ban_reason, banned_at
    `;
    const result = await this.pool.query(query, [banReason, id]);
    return result.rows[0];
  }

  async unbanUser(id: number) {
    const query = `
      UPDATE users
      SET is_banned = FALSE, ban_reason = NULL, banned_at = NULL, updated_at = NOW()
      WHERE id = $1
      RETURNING id, name, email, is_banned, ban_reason, banned_at
    `;
    const result = await this.pool.query(query, [id]);
    if (result.rows.length === 0) {
      throw new NotFoundException('User not found');
    }
    return result.rows[0];
  }

  async deleteUser(id: number) {
    const query = 'DELETE FROM users WHERE id = $1 RETURNING id';
    const result = await this.pool.query(query, [id]);
    if (result.rows.length === 0) {
      throw new NotFoundException('User not found');
    }
    return { id: result.rows[0].id };
  }
}

