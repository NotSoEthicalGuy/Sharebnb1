import { Injectable, Inject, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { Pool } from 'pg';
import { BookingsService } from '../bookings/bookings.service';

@Injectable()
export class ReviewsService {
  constructor(
    @Inject('DATABASE_POOL') private pool: Pool,
    private bookingsService: BookingsService,
  ) { }

  async create(reviewData: any, reviewerId: number) {
    const { property_id, booking_id, rating, review_text } = reviewData;

    // Check if booking exists and user is the guest
    const booking = await this.bookingsService.findById(booking_id);
    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.guest_id !== reviewerId) {
      throw new ForbiddenException('Unauthorized: You can only review your own bookings');
    }

    // Check if booking is completed
    if (booking.status !== 'confirmed' && booking.status !== 'completed') {
      throw new BadRequestException('You can only review completed bookings');
    }

    // Check if review already exists for this booking
    const existingReview = await this.findByBooking(booking_id);
    if (existingReview) {
      throw new BadRequestException('Review already exists for this booking');
    }

    const query = `
      INSERT INTO reviews (
        property_id, booking_id, reviewer_id, rating, review_text, created_at
      )
      VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING *
    `;

    const values = [property_id, booking_id, reviewerId, rating, review_text];
    const result = await this.pool.query(query, values);
    return result.rows[0];
  }

  async getAll() {
    const query = `
      SELECT r.*, p.title as property_title, u.name as reviewer_name
      FROM reviews r
      JOIN properties p ON r.property_id = p.id
      JOIN users u ON r.reviewer_id = u.id
      ORDER BY r.created_at DESC
    `;
    const result = await this.pool.query(query);
    return result.rows;
  }

  async findByProperty(propertyId: number) {
    const query = `
      SELECT r.*, u.name as reviewer_name, u.avatar as reviewer_avatar,
             b.check_in, b.check_out
      FROM reviews r
      JOIN users u ON r.reviewer_id = u.id
      JOIN bookings b ON r.booking_id = b.id
      WHERE r.property_id = $1
      ORDER BY r.created_at DESC
    `;
    const result = await this.pool.query(query, [propertyId]);
    return result.rows;
  }

  async findByReviewer(reviewerId: number) {
    const query = `
      SELECT r.*, p.title as property_title, p.city as property_city
      FROM reviews r
      JOIN properties p ON r.property_id = p.id
      WHERE r.reviewer_id = $1
      ORDER BY r.created_at DESC
    `;
    const result = await this.pool.query(query, [reviewerId]);
    return result.rows;
  }

  async findByBooking(bookingId: number) {
    const query = 'SELECT * FROM reviews WHERE booking_id = $1';
    const result = await this.pool.query(query, [bookingId]);
    return result.rows[0];
  }

  async getPropertyStats(propertyId: number) {
    const query = `
      SELECT 
        COUNT(*)::integer as total_reviews,
        AVG(rating)::numeric(10,2) as average_rating,
        COUNT(CASE WHEN rating = 5 THEN 1 END)::integer as "5_star",
        COUNT(CASE WHEN rating = 4 THEN 1 END)::integer as "4_star",
        COUNT(CASE WHEN rating = 3 THEN 1 END)::integer as "3_star",
        COUNT(CASE WHEN rating = 2 THEN 1 END)::integer as "2_star",
        COUNT(CASE WHEN rating = 1 THEN 1 END)::integer as "1_star"
      FROM reviews
      WHERE property_id = $1
    `;
    const result = await this.pool.query(query, [propertyId]);
    const stats = result.rows[0];

    // Ensure all counts are numbers (PostgreSQL COUNT returns bigint which might be a string)
    if (stats) {
      stats.total_reviews = parseInt(stats.total_reviews, 10) || 0;
      stats.average_rating = parseFloat(stats.average_rating) || 0;
      stats['5_star'] = parseInt(stats['5_star'], 10) || 0;
      stats['4_star'] = parseInt(stats['4_star'], 10) || 0;
      stats['3_star'] = parseInt(stats['3_star'], 10) || 0;
      stats['2_star'] = parseInt(stats['2_star'], 10) || 0;
      stats['1_star'] = parseInt(stats['1_star'], 10) || 0;
    }

    return stats;
  }

  async findById(id: number) {
    const query = 'SELECT * FROM reviews WHERE id = $1';
    const result = await this.pool.query(query, [id]);
    return result.rows[0];
  }

  async update(id: number, reviewData: { rating?: number; review_text?: string }, reviewerId: number) {
    const { rating, review_text } = reviewData;

    const existingReview = await this.findById(id);
    if (!existingReview) {
      throw new NotFoundException('Review not found');
    }

    if (existingReview.reviewer_id !== reviewerId) {
      throw new ForbiddenException('Unauthorized: You can only update your own reviews');
    }

    const query = `
      UPDATE reviews 
      SET rating = $1, review_text = $2, updated_at = NOW()
      WHERE id = $3
      RETURNING *
    `;

    const values = [rating, review_text, id];
    const result = await this.pool.query(query, values);
    return result.rows[0];
  }

  async delete(id: number, reviewerId: number) {
    const existingReview = await this.findById(id);
    if (!existingReview) {
      throw new NotFoundException('Review not found');
    }

    if (existingReview.reviewer_id !== reviewerId) {
      throw new ForbiddenException('Unauthorized: You can only delete your own reviews');
    }

    const query = 'DELETE FROM reviews WHERE id = $1 RETURNING id';
    const result = await this.pool.query(query, [id]);
    return result.rows[0];
  }

  async adminUpdate(id: number, reviewData: { rating?: number; review_text?: string }) {
    const { rating, review_text } = reviewData;

    const existingReview = await this.findById(id);
    if (!existingReview) {
      throw new NotFoundException('Review not found');
    }

    const query = `
      UPDATE reviews 
      SET rating = $1, review_text = $2, updated_at = NOW()
      WHERE id = $3
      RETURNING *
    `;

    const values = [rating, review_text, id];
    const result = await this.pool.query(query, values);
    return result.rows[0];
  }

  async adminDelete(id: number) {
    const existingReview = await this.findById(id);
    if (!existingReview) {
      throw new NotFoundException('Review not found');
    }

    const query = 'DELETE FROM reviews WHERE id = $1 RETURNING id';
    const result = await this.pool.query(query, [id]);
    return result.rows[0];
  }
}

