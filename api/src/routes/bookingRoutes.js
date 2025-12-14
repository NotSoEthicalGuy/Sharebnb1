const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Booking = require('../../models/Booking');
const Property = require('../../models/Property');

// Middleware to verify JWT token from cookies
const authenticateToken = (req, res, next) => {
  const { token } = req.cookies;

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'fasefraw4r5r3wq45wdfgw34twdfg', (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// POST /api/bookings - Create new booking (authenticated)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { property_id, check_in, check_out, guests, special_requests } = req.body;

    // Validate required fields
    if (!property_id || !check_in || !check_out || !guests) {
      return res.status(400).json({
        success: false,
        error: 'Property ID, check-in date, check-out date, and number of guests are required'
      });
    }

    // Check if property exists
    const property = await Property.findById(property_id);
    if (!property) {
      return res.status(404).json({
        success: false,
        error: 'Property not found'
      });
    }

    // Check availability
    const isAvailable = await Booking.checkAvailability(property_id, check_in, check_out);
    if (!isAvailable) {
      return res.status(400).json({
        success: false,
        error: 'Property is not available for the selected dates'
      });
    }

    // Calculate total price
    const priceCalculation = await Booking.calculateTotalPrice(property_id, check_in, check_out, guests);
    
    const bookingData = {
      property_id,
      guest_id: req.user.id,
      check_in,
      check_out,
      guests,
      total_price: priceCalculation.totalPrice,
      special_requests
    };

    const booking = await Booking.create(bookingData);
    
    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: {
        ...booking,
        priceBreakdown: priceCalculation
      }
    });
  } catch (error) {
    console.error('Error creating booking:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create booking',
      details: error.message
    });
  }
});

// GET /api/bookings - Get user's bookings (authenticated)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const bookings = await Booking.findByGuest(req.user.id);
    
    res.json({
      success: true,
      data: bookings
    });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch bookings',
      details: error.message
    });
  }
});

// GET /api/bookings/:id - Get booking by ID (authenticated)
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await Booking.findById(id);
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found'
      });
    }

    // Check if user is the guest or property owner
    if (booking.guest_id !== req.user.id && booking.owner_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized: You can only view your own bookings'
      });
    }

    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    console.error('Error fetching booking:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch booking',
      details: error.message
    });
  }
});

// PUT /api/bookings/:id/status - Update booking status (authenticated, property owner only)
router.put('/:id/status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, payment_status } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        error: 'Status is required'
      });
    }

    // Check if booking exists
    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found'
      });
    }

    // Check if user is the property owner
    if (booking.owner_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized: Only property owners can update booking status'
      });
    }

    const updatedBooking = await Booking.updateStatus(id, status, payment_status);
    
    res.json({
      success: true,
      message: 'Booking status updated successfully',
      data: updatedBooking
    });
  } catch (error) {
    console.error('Error updating booking status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update booking status',
      details: error.message
    });
  }
});

// DELETE /api/bookings/:id - Cancel booking (authenticated, guest only)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if booking exists
    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found'
      });
    }

    // Check if user is the guest
    if (booking.guest_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized: You can only cancel your own bookings'
      });
    }

    // Check if booking can be cancelled
    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        error: 'Booking is already cancelled'
      });
    }

    await Booking.updateStatus(id, 'cancelled');
    
    res.json({
      success: true,
      message: 'Booking cancelled successfully'
    });
  } catch (error) {
    console.error('Error cancelling booking:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to cancel booking',
      details: error.message
    });
  }
});

// GET /api/bookings/property/:propertyId - Get bookings for a property (authenticated, property owner only)
router.get('/property/:propertyId', authenticateToken, async (req, res) => {
  try {
    const { propertyId } = req.params;
    
    // Check if property exists and user is the owner
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({
        success: false,
        error: 'Property not found'
      });
    }

    if (property.owner_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized: You can only view bookings for your own properties'
      });
    }

    const bookings = await Booking.findByProperty(propertyId);
    
    res.json({
      success: true,
      data: bookings
    });
  } catch (error) {
    console.error('Error fetching property bookings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch property bookings',
      details: error.message
    });
  }
});

// POST /api/bookings/:id/calculate-price - Calculate booking price
router.post('/:id/calculate-price', async (req, res) => {
  try {
    const { id } = req.params;
    const { check_in, check_out, guests } = req.body;

    if (!check_in || !check_out || !guests) {
      return res.status(400).json({
        success: false,
        error: 'Check-in date, check-out date, and number of guests are required'
      });
    }

    const priceCalculation = await Booking.calculateTotalPrice(id, check_in, check_out, guests);
    
    res.json({
      success: true,
      data: priceCalculation
    });
  } catch (error) {
    console.error('Error calculating price:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate price',
      details: error.message
    });
  }
});

module.exports = router;
