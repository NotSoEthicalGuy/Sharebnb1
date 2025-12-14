import { Resolver, Query, ObjectType, Field, Int, Float, Context } from '@nestjs/graphql';
import { Injectable, Inject, UseGuards } from '@nestjs/common';
import { Pool } from 'pg';
import { GqlAuthGuard } from '../guards/gql-auth.guard';

// GraphQL Types
@ObjectType()
class UserType {
  @Field(() => Int)
  id: number;

  @Field()
  name: string;

  @Field()
  email: string;

  @Field({ nullable: true })
  phone?: string;

  @Field({ nullable: true })
  bio?: string;

  @Field()
  is_host: boolean;

  @Field()
  is_verified: boolean;
}

@ObjectType()
class PropertyType {
  @Field(() => Int)
  id: number;

  @Field()
  title: string;

  @Field()
  city: string;

  @Field(() => Float)
  price_per_night: number;

  @Field(() => Float, { nullable: true })
  average_rating?: number;
}

@ObjectType()
class BookingType {
  @Field(() => Int)
  id: number;

  @Field(() => Int)
  property_id: number;

  @Field()
  check_in: string;

  @Field()
  check_out: string;

  @Field(() => Float)
  total_price: number;

  @Field()
  status: string;

  @Field(() => PropertyType, { nullable: true })
  property?: PropertyType;
}

@ObjectType()
class ReviewType {
  @Field(() => Int)
  id: number;

  @Field(() => Int)
  property_id: number;

  @Field(() => Int)
  rating: number;

  @Field({ nullable: true })
  review_text?: string;

  @Field(() => PropertyType, { nullable: true })
  property?: PropertyType;
}

@ObjectType()
class DashboardData {
  @Field(() => UserType)
  user: UserType;

  @Field(() => [BookingType])
  bookings: BookingType[];

  @Field(() => [PropertyType])
  properties: PropertyType[];

  @Field(() => [ReviewType])
  reviews: ReviewType[];

  @Field(() => Int)
  totalBookings: number;

  @Field(() => Int)
  totalProperties: number;

  @Field(() => Float)
  totalRevenue: number;

  @Field(() => Float)
  averageRating: number;
}

@Resolver(() => DashboardData)
export class DashboardResolver {
  constructor(@Inject('DATABASE_POOL') private pool: Pool) {}

  @Query(() => DashboardData, { name: 'userDashboard' })
  @UseGuards(GqlAuthGuard)
  async getUserDashboard(@Context() context: any): Promise<DashboardData> {
    const req = context.req;
    const userId = req.user?.id;
    
    if (!userId) {
      throw new Error('User not authenticated');
    }

    // Get user data
    const userQuery = 'SELECT * FROM users WHERE id = $1';
    const userResult = await this.pool.query(userQuery, [userId]);
    const userData = userResult.rows[0];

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
          p.*,
          COALESCE(AVG(r.rating), 0) as average_rating,
          COUNT(r.id) as review_count
        FROM properties p
        LEFT JOIN reviews r ON p.id = r.property_id
        WHERE p.owner_id = $1
        GROUP BY p.id
        ORDER BY p.created_at DESC
        LIMIT 10
      `;
      const propertiesResult = await this.pool.query(propertiesQuery, [userId]);
      properties = propertiesResult.rows.map((row) => ({
        id: row.id,
        title: row.title,
        city: row.city,
        price_per_night: parseFloat(row.price_per_night),
        average_rating: parseFloat(row.average_rating) || 0,
      }));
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
        price_per_night: 0,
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
  }
}

