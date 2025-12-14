import { Injectable, Inject, NotFoundException, ForbiddenException, BadRequestException, forwardRef } from '@nestjs/common';
import { Pool } from 'pg';
import { PropertiesService } from '../properties/properties.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class BookingsService {
  constructor(
    @Inject('DATABASE_POOL') private pool: Pool,
    @Inject(forwardRef(() => PropertiesService))
    private propertiesService: PropertiesService,
    private notificationsService: NotificationsService,
  ) { }

  async create(bookingData: any, guestId: number) {
    const { property_id, check_in, check_out, guests, special_requests } = bookingData;

    // Check if property exists
    const property = await this.propertiesService.findById(property_id);
    if (!property) {
      throw new NotFoundException('Property not found');
    }

    // Check availability
    const isAvailable = await this.checkAvailability(property_id, check_in, check_out);
    if (!isAvailable) {
      throw new BadRequestException('Property is not available for the selected dates');
    }

    // Calculate total price
    const priceCalculation = await this.calculateTotalPrice(property_id, check_in, check_out, guests);

    const query = `
      INSERT INTO bookings (
        property_id, guest_id, check_in, check_out, guests, 
        total_price, special_requests, status, payment_status, created_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', 'pending', NOW())
      RETURNING *
    `;

    const values = [property_id, guestId, check_in, check_out, guests, priceCalculation.totalPrice, special_requests];
    const result = await this.pool.query(query, values);
    const booking = result.rows[0];

    // Get property owner and guest info for notification
    const propertyQuery = `
      SELECT p.owner_id, p.title, u.name as guest_name
      FROM properties p
      JOIN users u ON u.id = $1
      WHERE p.id = $2
    `;
    const propertyResult = await this.pool.query(propertyQuery, [guestId, property_id]);
    const propertyInfo = propertyResult.rows[0];

    // Create notification for host
    if (propertyInfo && propertyInfo.owner_id) {
      await this.notificationsService.create({
        user_id: propertyInfo.owner_id,
        type: 'booking_request',
        title: 'New Booking Request',
        message: `${propertyInfo.guest_name} has requested to book "${propertyInfo.title}" from ${check_in} to ${check_out}`,
        related_id: booking.id,
        related_type: 'booking',
      });
    }

    return { ...booking, priceBreakdown: priceCalculation };
  }

  async getAll() {
    const query = `
      SELECT b.*, p.title as property_title, u.name as guest_name,
             pi.image_url as property_image
      FROM bookings b
      JOIN properties p ON b.property_id = p.id
      JOIN users u ON b.guest_id = u.id
      LEFT JOIN property_images pi ON p.id = pi.property_id AND pi.is_primary = true
      ORDER BY b.created_at DESC
    `;
    const result = await this.pool.query(query);
    return result.rows;
  }

  async findById(id: number) {
    const query = `
      SELECT b.*, p.title as property_title, p.address as property_address,
             p.city as property_city, u.name as guest_name, u.email as guest_email,
             owner.name as owner_name, owner.email as owner_email, p.owner_id
      FROM bookings b
      JOIN properties p ON b.property_id = p.id
      JOIN users u ON b.guest_id = u.id
      JOIN users owner ON p.owner_id = owner.id
      WHERE b.id = $1
    `;
    const result = await this.pool.query(query, [id]);
    return result.rows[0];
  }

  async findByGuest(guestId: number) {
    const query = `
      SELECT b.*, p.title as property_title, p.address as property_address,
             p.city as property_city, p.price_per_night,
             pi.image_url as property_image,
             r.id as review_id, r.rating as review_rating, r.review_text as review_text
      FROM bookings b
      JOIN properties p ON b.property_id = p.id
      LEFT JOIN property_images pi ON p.id = pi.property_id AND pi.is_primary = true
      LEFT JOIN reviews r ON b.id = r.booking_id
      WHERE b.guest_id = $1
      ORDER BY b.created_at DESC
    `;
    const result = await this.pool.query(query, [guestId]);
    return result.rows;
  }

  async findByProperty(propertyId: number) {
    const query = `
      SELECT b.*, u.name as guest_name, u.email as guest_email
      FROM bookings b
      JOIN users u ON b.guest_id = u.id
      WHERE b.property_id = $1
      ORDER BY b.check_in ASC
    `;
    const result = await this.pool.query(query, [propertyId]);
    return result.rows;
  }

  async updateStatus(id: number, status: string, paymentStatus?: string) {
    let query = 'UPDATE bookings SET status = $1, updated_at = NOW()';
    let values: (string | number)[] = [status];

    if (paymentStatus) {
      query += ', payment_status = $2 WHERE id = $3 RETURNING *';
      values.push(paymentStatus, id);
    } else {
      query += ' WHERE id = $2 RETURNING *';
      values.push(id);
    }

    const result = await this.pool.query(query, values);
    return result.rows[0];
  }

  async checkAvailability(propertyId: number, checkIn: string, checkOut: string, excludeBookingId?: number) {
    let query = `
      SELECT COUNT(*) as conflict_count
      FROM bookings
      WHERE property_id = $1 
      AND status IN ('pending', 'confirmed')
      AND (
        (check_in <= $2 AND check_out > $2) OR
        (check_in < $3 AND check_out >= $3) OR
        (check_in >= $2 AND check_out <= $3)
      )
    `;

    let values = [propertyId, checkIn, checkOut];

    if (excludeBookingId) {
      query += ' AND id != $4';
      values.push(excludeBookingId);
    }

    const result = await this.pool.query(query, values);
    return parseInt(result.rows[0].conflict_count) === 0;
  }

  async getBookedDates(propertyId: number) {
    const query = `
      SELECT 
        id,
        check_in, 
        check_out,
        guests,
        status,
        total_price
      FROM bookings
      WHERE property_id = $1 
      AND status IN ('pending', 'confirmed')
      ORDER BY check_in ASC
    `;
    const result = await this.pool.query(query, [propertyId]);
    return result.rows;
  }

  async calculateTotalPrice(propertyId: number, checkIn: string, checkOut: string, guests: number) {
    const query = `
      SELECT price_per_night, max_guests
      FROM properties
      WHERE id = $1 AND is_active = true
    `;
    const result = await this.pool.query(query, [propertyId]);

    if (result.rows.length === 0) {
      throw new NotFoundException('Property not found');
    }

    const property = result.rows[0];

    if (guests > property.max_guests) {
      throw new BadRequestException('Number of guests exceeds property capacity');
    }

    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const nights = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
    const totalPrice = property.price_per_night * nights;

    return {
      pricePerNight: parseFloat(property.price_per_night),
      nights,
      totalPrice: parseFloat(totalPrice.toString()),
      maxGuests: property.max_guests,
    };
  }

  async delete(id: number) {
    const query = 'DELETE FROM bookings WHERE id = $1 RETURNING id';
    const result = await this.pool.query(query, [id]);
    return result.rows[0];
  }

  async acceptBooking(bookingId: number, ownerId: number) {
    const booking = await this.findById(bookingId);
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${bookingId} not found`);
    }

    if (booking.owner_id !== ownerId) {
      throw new ForbiddenException('Only property owners can accept bookings');
    }

    if (booking.status !== 'pending') {
      throw new BadRequestException(`Cannot accept booking with status: ${booking.status}`);
    }

    // Update booking status to confirmed
    const updatedBooking = await this.updateStatus(bookingId, 'confirmed');

    // Format dates for notification
    const checkInDate = new Date(booking.check_in).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
    const checkOutDate = new Date(booking.check_out).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });

    // Create notification for guest with booking details
    await this.notificationsService.create({
      user_id: booking.guest_id,
      type: 'booking_accepted',
      title: 'Booking Accepted! 🎉',
      message: `Great news! Your booking for "${booking.property_title}" has been accepted. Check-in: ${checkInDate}, Check-out: ${checkOutDate}, Guests: ${booking.guests}, Total: $${parseFloat(booking.total_price).toFixed(2)}`,
      related_id: bookingId,
      related_type: 'booking',
    });

    return updatedBooking;
  }

  async rejectBooking(bookingId: number, ownerId: number) {
    const booking = await this.findById(bookingId);
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${bookingId} not found`);
    }

    if (booking.owner_id !== ownerId) {
      throw new ForbiddenException('Only property owners can reject bookings');
    }

    if (booking.status !== 'pending') {
      throw new BadRequestException(`Cannot reject booking with status: ${booking.status}`);
    }

    // Update booking status to cancelled
    const updatedBooking = await this.updateStatus(bookingId, 'cancelled');

    // Format dates for notification
    const checkInDate = new Date(booking.check_in).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
    const checkOutDate = new Date(booking.check_out).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });

    // Create notification for guest with booking details
    await this.notificationsService.create({
      user_id: booking.guest_id,
      type: 'booking_rejected',
      title: 'Booking Request Rejected',
      message: `Unfortunately, your booking request for "${booking.property_title}" (${checkInDate} - ${checkOutDate}, ${booking.guests} guests) has been rejected by the host. You can search for other available properties.`,
      related_id: bookingId,
      related_type: 'booking',
    });

    return updatedBooking;
  }
}

