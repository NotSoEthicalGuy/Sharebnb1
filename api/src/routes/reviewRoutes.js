const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Review = require('../../models/Review');
const Booking = require('../../models/Booking');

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

// POST /api/reviews - Create new review (authenticated)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { property_id, booking_id, rating, review_text } = req.body;

    // Validate required fields
    if (!property_id || !booking_id || !rating) {
      return res.status(400).json({
        success: false,
        error: 'Property ID, booking ID, and rating are required'
      });
    }

    // Validate rating
    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        error: 'Rating must be between 1 and 5'
      });
    }

    // Check if booking exists and user is the guest
    const booking = await Booking.findById(booking_id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found'
      });
    }

    if (booking.guest_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized: You can only review your own bookings'
      });
    }

    // Check if booking is completed
    if (booking.status !== 'confirmed' && booking.status !== 'completed') {
      return res.status(400).json({
        success: false,
        error: 'You can only review completed bookings'
      });
    }

    // Check if review already exists for this booking
    const existingReview = await Review.findByBooking(booking_id);
    if (existingReview) {
      return res.status(400).json({
        success: false,
        error: 'Review already exists for this booking'
      });
    }

    const reviewData = {
      property_id,
      booking_id,
      reviewer_id: req.user.id,
      rating,
      review_text
    };

    const review = await Review.create(reviewData);
    
    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: review
    });
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create review',
      details: error.message
    });
  }
});

// GET /api/reviews/property/:propertyId - Get reviews for a property
router.get('/property/:propertyId', async (req, res) => {
  try {
    const { propertyId } = req.params;
    const reviews = await Review.findByProperty(propertyId);
    
    res.json({
      success: true,
      data: reviews
    });
  } catch (error) {
    console.error('Error fetching property reviews:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reviews',
      details: error.message
    });
  }
});

// GET /api/reviews/user/:userId - Get reviews by a user
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const reviews = await Review.findByReviewer(userId);
    
    res.json({
      success: true,
      data: reviews
    });
  } catch (error) {
    console.error('Error fetching user reviews:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reviews',
      details: error.message
    });
  }
});

// GET /api/reviews/property/:propertyId/stats - Get property review statistics
router.get('/property/:propertyId/stats', async (req, res) => {
  try {
    const { propertyId } = req.params;
    const stats = await Review.getPropertyStats(propertyId);
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching review stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch review statistics',
      details: error.message
    });
  }
});

// PUT /api/reviews/:id - Update review (authenticated, reviewer only)
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, review_text } = req.body;

    // Validate rating if provided
    if (rating && (rating < 1 || rating > 5)) {
      return res.status(400).json({
        success: false,
        error: 'Rating must be between 1 and 5'
      });
    }

    // Check if review exists
    const existingReview = await Review.findById(id);
    if (!existingReview) {
      return res.status(404).json({
        success: false,
        error: 'Review not found'
      });
    }

    // Check if user is the reviewer
    if (existingReview.reviewer_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized: You can only update your own reviews'
      });
    }

    const updatedReview = await Review.update(id, { rating, review_text });
    
    res.json({
      success: true,
      message: 'Review updated successfully',
      data: updatedReview
    });
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update review',
      details: error.message
    });
  }
});

// DELETE /api/reviews/:id - Delete review (authenticated, reviewer only)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if review exists
    const existingReview = await Review.findById(id);
    if (!existingReview) {
      return res.status(404).json({
        success: false,
        error: 'Review not found'
      });
    }

    // Check if user is the reviewer
    if (existingReview.reviewer_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized: You can only delete your own reviews'
      });
    }

    await Review.delete(id);
    
    res.json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete review',
      details: error.message
    });
  }
});

module.exports = router;
