const express = require('express');
const router = express.Router();
const { authenticateToken, isAdmin } = require('../../middleware/adminAuth');
const User = require('../../models/User');
const Property = require('../../models/Property');
const Booking = require('../../models/Booking');
const Review = require('../../models/Review');
const bcrypt = require('bcrypt');
const pool = require('../../db');

// Apply admin authentication to all routes
router.use(authenticateToken);
router.use(isAdmin);

// ==================== USER MANAGEMENT ====================

// GET /api/admin/users - Get all users
router.get('/users', async (req, res) => {
  try {
    const users = await User.getAll();
    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch users'
    });
  }
});

// GET /api/admin/users/:id - Get user by ID
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user'
    });
  }
});

// PUT /api/admin/users/:id - Update user
router.put('/users/:id', async (req, res) => {
  try {
    const { name, email, phone, bio, is_host, role, is_verified } = req.body;
    
    const updatedUser = await User.update(req.params.id, {
      name,
      email,
      phone,
      bio,
      is_host,
      role,
      is_verified
    });
    
    res.json({
      success: true,
      message: 'User updated successfully',
      data: updatedUser
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user'
    });
  }
});

// DELETE /api/admin/users/:id - Delete user
router.delete('/users/:id', async (req, res) => {
  try {
    // Prevent admin from deleting themselves
    if (parseInt(req.params.id) === req.user.id) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete your own account'
      });
    }
    
    await User.delete(req.params.id);
    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete user'
    });
  }
});

// POST /api/admin/users - Create user (admin only)
router.post('/users', async (req, res) => {
  try {
    const { name, email, password, phone, bio, is_host, role } = req.body;
    
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Name, email, and password are required'
      });
    }
    
    // Check if email already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'User already exists with this email'
      });
    }
    
    // Hash password
    const bcryptSalt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(password, bcryptSalt);
    
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      bio,
      is_host: is_host || false,
      role: role || 'user'
    });
    
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: newUser
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create user'
    });
  }
});

// ==================== PROPERTY MANAGEMENT ====================

// GET /api/admin/properties - Get all properties (including inactive)
router.get('/properties', async (req, res) => {
  try {
    // Admin can see all properties, including inactive ones
    const query = `
      SELECT p.*, u.name as owner_name, u.avatar as owner_avatar,
             AVG(r.rating) as average_rating,
             COUNT(r.id) as review_count
      FROM properties p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN reviews r ON p.id = r.property_id
      GROUP BY p.id, u.name, u.avatar
      ORDER BY p.created_at DESC
    `;
    const result = await pool.query(query);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching properties:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch properties'
    });
  }
});

// GET /api/admin/properties/:id - Get property by ID
router.get('/properties/:id', async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({
        success: false,
        error: 'Property not found'
      });
    }
    res.json({
      success: true,
      data: property
    });
  } catch (error) {
    console.error('Error fetching property:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch property'
    });
  }
});

// PUT /api/admin/properties/:id - Update property
router.put('/properties/:id', async (req, res) => {
  try {
    const updatedProperty = await Property.update(req.params.id, req.body);
    res.json({
      success: true,
      message: 'Property updated successfully',
      data: updatedProperty
    });
  } catch (error) {
    console.error('Error updating property:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update property'
    });
  }
});

// DELETE /api/admin/properties/:id - Delete property
router.delete('/properties/:id', async (req, res) => {
  try {
    await Property.delete(req.params.id);
    res.json({
      success: true,
      message: 'Property deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting property:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete property'
    });
  }
});

// ==================== BOOKING MANAGEMENT ====================

// GET /api/admin/bookings - Get all bookings
router.get('/bookings', async (req, res) => {
  try {
    const bookings = await Booking.getAll();
    res.json({
      success: true,
      data: bookings
    });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch bookings'
    });
  }
});

// GET /api/admin/bookings/:id - Get booking by ID
router.get('/bookings/:id', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found'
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
      error: 'Failed to fetch booking'
    });
  }
});

// PUT /api/admin/bookings/:id - Update booking
router.put('/bookings/:id', async (req, res) => {
  try {
    const { status, payment_status } = req.body;
    const updatedBooking = await Booking.update(req.params.id, {
      status,
      payment_status
    });
    res.json({
      success: true,
      message: 'Booking updated successfully',
      data: updatedBooking
    });
  } catch (error) {
    console.error('Error updating booking:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update booking'
    });
  }
});

// DELETE /api/admin/bookings/:id - Delete booking
router.delete('/bookings/:id', async (req, res) => {
  try {
    await Booking.delete(req.params.id);
    res.json({
      success: true,
      message: 'Booking deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting booking:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete booking'
    });
  }
});

// ==================== REVIEW MANAGEMENT ====================

// GET /api/admin/reviews - Get all reviews
router.get('/reviews', async (req, res) => {
  try {
    const reviews = await Review.getAll();
    res.json({
      success: true,
      data: reviews
    });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reviews'
    });
  }
});

// GET /api/admin/reviews/:id - Get review by ID
router.get('/reviews/:id', async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({
        success: false,
        error: 'Review not found'
      });
    }
    res.json({
      success: true,
      data: review
    });
  } catch (error) {
    console.error('Error fetching review:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch review'
    });
  }
});

// PUT /api/admin/reviews/:id - Update review
router.put('/reviews/:id', async (req, res) => {
  try {
    const { rating, review_text } = req.body;
    const updatedReview = await Review.update(req.params.id, {
      rating,
      review_text
    });
    res.json({
      success: true,
      message: 'Review updated successfully',
      data: updatedReview
    });
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update review'
    });
  }
});

// DELETE /api/admin/reviews/:id - Delete review
router.delete('/reviews/:id', async (req, res) => {
  try {
    await Review.delete(req.params.id);
    res.json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete review'
    });
  }
});

module.exports = router;
