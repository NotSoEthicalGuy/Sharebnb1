const pool = require('../db');

class Review {
  static async create(reviewData) {
    const {
      property_id,
      booking_id,
      reviewer_id,
      rating,
      review_text
    } = reviewData;
    
    const query = `
      INSERT INTO reviews (
        property_id, booking_id, reviewer_id, rating, review_text, created_at
      )
      VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING *
    `;
    
    const values = [property_id, booking_id, reviewer_id, rating, review_text];
    
    try {
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in Review.create:', error);
      throw error;
    }
  }

  static async findByProperty(propertyId) {
    try {
      const query = `
        SELECT r.*, u.name as reviewer_name, u.avatar as reviewer_avatar,
               b.check_in, b.check_out
        FROM reviews r
        JOIN users u ON r.reviewer_id = u.id
        JOIN bookings b ON r.booking_id = b.id
        WHERE r.property_id = $1
        ORDER BY r.created_at DESC
      `;
      const result = await pool.query(query, [propertyId]);
      return result.rows;
    } catch (error) {
      console.error('Database error in Review.findByProperty:', error);
      throw error;
    }
  }

  static async findByReviewer(reviewerId) {
    try {
      const query = `
        SELECT r.*, p.title as property_title, p.city as property_city
        FROM reviews r
        JOIN properties p ON r.property_id = p.id
        WHERE r.reviewer_id = $1
        ORDER BY r.created_at DESC
      `;
      const result = await pool.query(query, [reviewerId]);
      return result.rows;
    } catch (error) {
      console.error('Database error in Review.findByReviewer:', error);
      throw error;
    }
  }

  static async getPropertyStats(propertyId) {
    try {
      const query = `
        SELECT 
          COUNT(*) as total_reviews,
          AVG(rating) as average_rating,
          COUNT(CASE WHEN rating = 5 THEN 1 END) as five_star,
          COUNT(CASE WHEN rating = 4 THEN 1 END) as four_star,
          COUNT(CASE WHEN rating = 3 THEN 1 END) as three_star,
          COUNT(CASE WHEN rating = 2 THEN 1 END) as two_star,
          COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star
        FROM reviews
        WHERE property_id = $1
      `;
      const result = await pool.query(query, [propertyId]);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in Review.getPropertyStats:', error);
      throw error;
    }
  }

  static async update(id, reviewData) {
    try {
      const { rating, review_text } = reviewData;
      
      const query = `
        UPDATE reviews 
        SET rating = $1, review_text = $2, updated_at = NOW()
        WHERE id = $3
        RETURNING *
      `;
      
      const values = [rating, review_text, id];
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in Review.update:', error);
      throw error;
    }
  }

  static async delete(id) {
    try {
      const query = 'DELETE FROM reviews WHERE id = $1 RETURNING id';
      const result = await pool.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in Review.delete:', error);
      throw error;
    }
  }

  static async findByBooking(bookingId) {
    try {
      const query = 'SELECT * FROM reviews WHERE booking_id = $1';
      const result = await pool.query(query, [bookingId]);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in Review.findByBooking:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const query = `
        SELECT r.*, u.name as reviewer_name, u.avatar as reviewer_avatar,
               p.title as property_title, p.city as property_city
        FROM reviews r
        JOIN users u ON r.reviewer_id = u.id
        JOIN properties p ON r.property_id = p.id
        WHERE r.id = $1
      `;
      const result = await pool.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in Review.findById:', error);
      throw error;
    }
  }

  static async getAll() {
    try {
      const query = `
        SELECT r.*, u.name as reviewer_name, u.avatar as reviewer_avatar,
               p.title as property_title, p.city as property_city,
               b.check_in, b.check_out
        FROM reviews r
        JOIN users u ON r.reviewer_id = u.id
        JOIN properties p ON r.property_id = p.id
        LEFT JOIN bookings b ON r.booking_id = b.id
        ORDER BY r.created_at DESC
      `;
      const result = await pool.query(query);
      return result.rows;
    } catch (error) {
      console.error('Database error in Review.getAll:', error);
      throw error;
    }
  }
}

module.exports = Review;
