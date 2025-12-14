// This file handles all database operations for bookings

const pool = require('../db');

class Booking {
  // Create a new booking (starts as 'pending' status)
  static async create(bookingData) {
    const {
      property_id,
      guest_id,
      check_in,
      check_out,
      guests,
      total_price,
      special_requests
    } = bookingData;
    
    // Save booking to database with 'pending' status
    const query = `
      INSERT INTO bookings (
        property_id, guest_id, check_in, check_out, guests, 
        total_price, special_requests, status, payment_status, created_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', 'pending', NOW())
      RETURNING *
    `;
    
    const values = [property_id, guest_id, check_in, check_out, guests, total_price, special_requests];
    
    try {
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in Booking.create:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const query = `
        SELECT b.*, p.title as property_title, p.address as property_address,
               p.city as property_city, u.name as guest_name, u.email as guest_email,
               owner.name as owner_name, owner.email as owner_email
        FROM bookings b
        JOIN properties p ON b.property_id = p.id
        JOIN users u ON b.guest_id = u.id
        JOIN users owner ON p.owner_id = owner.id
        WHERE b.id = $1
      `;
      const result = await pool.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in Booking.findById:', error);
      throw error;
    }
  }

  static async findByGuest(guestId) {
    try {
      const query = `
        SELECT b.*, p.title as property_title, p.address as property_address,
               p.city as property_city, p.price_per_night,
               pi.image_url as property_image
        FROM bookings b
        JOIN properties p ON b.property_id = p.id
        LEFT JOIN property_images pi ON p.id = pi.property_id AND pi.is_primary = true
        WHERE b.guest_id = $1
        ORDER BY b.created_at DESC
      `;
      const result = await pool.query(query, [guestId]);
      return result.rows;
    } catch (error) {
      console.error('Database error in Booking.findByGuest:', error);
      throw error;
    }
  }

  static async findByProperty(propertyId) {
    try {
      const query = `
        SELECT b.*, u.name as guest_name, u.email as guest_email
        FROM bookings b
        JOIN users u ON b.guest_id = u.id
        WHERE b.property_id = $1
        ORDER BY b.check_in ASC
      `;
      const result = await pool.query(query, [propertyId]);
      return result.rows;
    } catch (error) {
      console.error('Database error in Booking.findByProperty:', error);
      throw error;
    }
  }

  static async updateStatus(id, status, paymentStatus = null) {
    try {
      let query = 'UPDATE bookings SET status = $1, updated_at = NOW()';
      let values = [status];
      
      if (paymentStatus) {
        query += ', payment_status = $2 WHERE id = $3 RETURNING *';
        values.push(paymentStatus, id);
      } else {
        query += ' WHERE id = $2 RETURNING *';
        values.push(id);
      }
      
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in Booking.updateStatus:', error);
      throw error;
    }
  }

  // Check if a property is available for the requested dates
  // Looks for any overlapping bookings that are pending or confirmed
  static async checkAvailability(propertyId, checkIn, checkOut, excludeBookingId = null) {
    try {
      // Check if any existing bookings overlap with the requested dates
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
      
      // If updating a booking, don't count that booking as a conflict
      if (excludeBookingId) {
        query += ' AND id != $4';
        values.push(excludeBookingId);
      }
      
      const result = await pool.query(query, values);
      // Return true if no conflicts (count is 0)
      return parseInt(result.rows[0].conflict_count) === 0;
    } catch (error) {
      console.error('Database error in Booking.checkAvailability:', error);
      throw error;
    }
  }

  static async getBookedDates(propertyId) {
    try {
      const query = `
        SELECT check_in, check_out
        FROM bookings
        WHERE property_id = $1 
        AND status IN ('pending', 'confirmed')
        ORDER BY check_in ASC
      `;
      const result = await pool.query(query, [propertyId]);
      return result.rows;
    } catch (error) {
      console.error('Database error in Booking.getBookedDates:', error);
      throw error;
    }
  }

  // Calculate the total price for a booking
  // Makes sure guest count is okay, then calculates: nights × price per night
  static async calculateTotalPrice(propertyId, checkIn, checkOut, guests) {
    try {
      // Get the property's price and max guests
      const query = `
        SELECT price_per_night, max_guests
        FROM properties
        WHERE id = $1 AND is_active = true
      `;
      const result = await pool.query(query, [propertyId]);
      
      if (result.rows.length === 0) {
        throw new Error('Property not found');
      }
      
      const property = result.rows[0];
      
      // Make sure they're not trying to book for more guests than allowed
      if (guests > property.max_guests) {
        throw new Error('Number of guests exceeds property capacity');
      }
      
      // Figure out how many nights
      const checkInDate = new Date(checkIn);
      const checkOutDate = new Date(checkOut);
      const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
      
      // Total = price per night × number of nights
      const totalPrice = property.price_per_night * nights;
      
      return {
        pricePerNight: parseFloat(property.price_per_night),
        nights,
        totalPrice: parseFloat(totalPrice),
        maxGuests: property.max_guests
      };
    } catch (error) {
      console.error('Database error in Booking.calculateTotalPrice:', error);
      throw error;
    }
  }

  static async delete(id) {
    try {
      const query = 'DELETE FROM bookings WHERE id = $1 RETURNING id';
      const result = await pool.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in Booking.delete:', error);
      throw error;
    }
  }

  static async getAll() {
    try {
      const query = `
        SELECT b.*, p.title as property_title, p.address as property_address,
               p.city as property_city, u.name as guest_name, u.email as guest_email,
               owner.name as owner_name, owner.email as owner_email
        FROM bookings b
        JOIN properties p ON b.property_id = p.id
        JOIN users u ON b.guest_id = u.id
        JOIN users owner ON p.owner_id = owner.id
        ORDER BY b.created_at DESC
      `;
      const result = await pool.query(query);
      return result.rows;
    } catch (error) {
      console.error('Database error in Booking.getAll:', error);
      throw error;
    }
  }

  static async update(id, bookingData) {
    try {
      const { status, payment_status } = bookingData;
      let query = 'UPDATE bookings SET updated_at = NOW()';
      const values = [];
      let paramCount = 1;
      
      if (status !== undefined) {
        query += `, status = $${paramCount}`;
        values.push(status);
        paramCount++;
      }
      
      if (payment_status !== undefined) {
        query += `, payment_status = $${paramCount}`;
        values.push(payment_status);
        paramCount++;
      }
      
      query += ` WHERE id = $${paramCount} RETURNING *`;
      values.push(id);
      
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in Booking.update:', error);
      throw error;
    }
  }
}

module.exports = Booking;
