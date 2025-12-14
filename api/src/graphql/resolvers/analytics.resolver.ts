import { Resolver, Query, Args, ObjectType, Field, Int, Float, Context } from '@nestjs/graphql';
import { Injectable, Inject, UseGuards } from '@nestjs/common';
import { Pool } from 'pg';
import { GqlAuthGuard } from '../guards/gql-auth.guard';

@ObjectType()
class BookingMonthType {
  @Field()
  month: string;

  @Field(() => Int)
  count: number;

  @Field(() => Float)
  revenue: number;
}

@ObjectType()
class PropertyAnalytics {
  @Field(() => Int)
  propertyId: number;

  @Field()
  propertyTitle: string;

  @Field(() => Int)
  totalBookings: number;

  @Field(() => Float)
  totalRevenue: number;

  @Field(() => Float)
  averageRating: number;

  @Field(() => Float)
  occupancyRate: number;

  @Field(() => Int)
  views: number;
}

@ObjectType()
class AnalyticsData {
  @Field(() => Int)
  totalProperties: number;

  @Field(() => Int)
  totalBookings: number;

  @Field(() => Float)
  totalRevenue: number;

  @Field(() => Float)
  averageRating: number;

  @Field(() => [PropertyAnalytics])
  topProperties: PropertyAnalytics[];

  @Field(() => [BookingMonthType])
  bookingsByMonth: BookingMonthType[];
}

@Resolver(() => AnalyticsData)
export class AnalyticsResolver {
  constructor(@Inject('DATABASE_POOL') private pool: Pool) {}

  @Query(() => AnalyticsData, { name: 'propertyAnalytics' })
  @UseGuards(GqlAuthGuard)
  async getPropertyAnalytics(
    @Context() context: any,
    @Args('propertyId', { nullable: true, type: () => Number }) propertyId?: number,
  ): Promise<AnalyticsData> {
    const req = context.req;
    const userId = req.user?.id;
    
    if (!userId) {
      throw new Error('User not authenticated');
    }

    // Base query for properties owned by user
    let propertiesQuery = `
      SELECT p.id, p.title
      FROM properties p
      WHERE p.owner_id = $1
    `;
    const propertiesParams = [userId];

    if (propertyId) {
      propertiesQuery += ' AND p.id = $2';
      propertiesParams.push(propertyId);
    }

    const propertiesResult = await this.pool.query(propertiesQuery, propertiesParams);
    const propertyIds = propertiesResult.rows.map((p) => p.id);

    if (propertyIds.length === 0) {
      return {
        totalProperties: 0,
        totalBookings: 0,
        totalRevenue: 0,
        averageRating: 0,
        topProperties: [],
        bookingsByMonth: [],
      };
    }

    // Get overall statistics
    const statsQuery = `
      SELECT 
        COUNT(DISTINCT p.id) as total_properties,
        COUNT(DISTINCT b.id) as total_bookings,
        COALESCE(SUM(b.total_price), 0) as total_revenue,
        COALESCE(AVG(r.rating), 0) as average_rating
      FROM properties p
      LEFT JOIN bookings b ON p.id = b.property_id AND b.status = 'confirmed'
      LEFT JOIN reviews r ON p.id = r.property_id
      WHERE p.id = ANY($1)
    `;
    const statsResult = await this.pool.query(statsQuery, [propertyIds]);
    const stats = statsResult.rows[0];

    // Get top properties by revenue
    const topPropertiesQuery = `
      SELECT 
        p.id as property_id,
        p.title as property_title,
        COUNT(DISTINCT b.id) as total_bookings,
        COALESCE(SUM(b.total_price), 0) as total_revenue,
        COALESCE(AVG(r.rating), 0) as average_rating,
        COUNT(DISTINCT b.id) * 100.0 / NULLIF(
          (SELECT COUNT(*) FROM bookings b2 
           WHERE b2.property_id = p.id AND b2.status = 'confirmed'), 0
        ) as occupancy_rate
      FROM properties p
      LEFT JOIN bookings b ON p.id = b.property_id AND b.status = 'confirmed'
      LEFT JOIN reviews r ON p.id = r.property_id
      WHERE p.id = ANY($1)
      GROUP BY p.id, p.title
      ORDER BY total_revenue DESC
      LIMIT 10
    `;
    const topPropertiesResult = await this.pool.query(topPropertiesQuery, [propertyIds]);
    const topProperties = topPropertiesResult.rows.map((row) => ({
      propertyId: row.property_id,
      propertyTitle: row.property_title,
      totalBookings: parseInt(row.total_bookings) || 0,
      totalRevenue: parseFloat(row.total_revenue) || 0,
      averageRating: parseFloat(row.average_rating) || 0,
      occupancyRate: parseFloat(row.occupancy_rate) || 0,
      views: 0, // Would need a views table for this
    }));

    // Get bookings by month
    const bookingsByMonthQuery = `
      SELECT 
        TO_CHAR(b.check_in, 'YYYY-MM') as month,
        COUNT(*) as count,
        COALESCE(SUM(b.total_price), 0) as revenue
      FROM bookings b
      WHERE b.property_id = ANY($1) 
        AND b.status = 'confirmed'
        AND b.check_in >= NOW() - INTERVAL '12 months'
      GROUP BY TO_CHAR(b.check_in, 'YYYY-MM')
      ORDER BY month ASC
    `;
    const bookingsByMonthResult = await this.pool.query(bookingsByMonthQuery, [propertyIds]);
    const bookingsByMonth = bookingsByMonthResult.rows.map((row) => ({
      month: row.month,
      count: parseInt(row.count) || 0,
      revenue: parseFloat(row.revenue) || 0,
    }));

    return {
      totalProperties: parseInt(stats.total_properties) || 0,
      totalBookings: parseInt(stats.total_bookings) || 0,
      totalRevenue: parseFloat(stats.total_revenue) || 0,
      averageRating: parseFloat(stats.average_rating) || 0,
      topProperties,
      bookingsByMonth,
    };
  }

  @Query(() => [PropertyAnalytics], { name: 'searchProperties' })
  async searchProperties(
    @Args('city', { nullable: true }) city?: string,
    @Args('country', { nullable: true }) country?: string,
    @Args('minPrice', { nullable: true, type: () => Number }) minPrice?: number,
    @Args('maxPrice', { nullable: true, type: () => Number }) maxPrice?: number,
    @Args('guests', { nullable: true, type: () => Number }) guests?: number,
    @Args('limit', { nullable: true, type: () => Number, defaultValue: 20 }) limit: number = 20,
    @Args('offset', { nullable: true, type: () => Number, defaultValue: 0 }) offset: number = 0,
  ): Promise<PropertyAnalytics[]> {
    let query = `
      SELECT 
        p.id as property_id,
        p.title as property_title,
        COUNT(DISTINCT b.id) as total_bookings,
        COALESCE(SUM(b.total_price), 0) as total_revenue,
        COALESCE(AVG(r.rating), 0) as average_rating,
        0 as occupancy_rate,
        0 as views
      FROM properties p
      LEFT JOIN bookings b ON p.id = b.property_id AND b.status = 'confirmed'
      LEFT JOIN reviews r ON p.id = r.property_id
      WHERE p.is_active = true
    `;
    const params: any[] = [];
    let paramCount = 1;

    if (city) {
      query += ` AND LOWER(p.city) LIKE LOWER($${paramCount})`;
      params.push(`%${city}%`);
      paramCount++;
    }

    if (country) {
      query += ` AND LOWER(p.country) LIKE LOWER($${paramCount})`;
      params.push(`%${country}%`);
      paramCount++;
    }

    if (minPrice) {
      query += ` AND p.price_per_night >= $${paramCount}`;
      params.push(minPrice);
      paramCount++;
    }

    if (maxPrice) {
      query += ` AND p.price_per_night <= $${paramCount}`;
      params.push(maxPrice);
      paramCount++;
    }

    if (guests) {
      query += ` AND p.max_guests >= $${paramCount}`;
      params.push(guests);
      paramCount++;
    }

    query += ` GROUP BY p.id, p.title ORDER BY p.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await this.pool.query(query, params);
    return result.rows.map((row) => ({
      propertyId: row.property_id,
      propertyTitle: row.property_title,
      totalBookings: parseInt(row.total_bookings) || 0,
      totalRevenue: parseFloat(row.total_revenue) || 0,
      averageRating: parseFloat(row.average_rating) || 0,
      occupancyRate: 0,
      views: 0,
    }));
  }
}

