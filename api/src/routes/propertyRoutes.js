// This file handles all property-related API endpoints
// IMPORTANT: Route order matters! Specific routes like /my-listings must come before /:id

const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();
const Property = require('../../models/Property');
const Booking = require('../../models/Booking');
const Review = require('../../models/Review');

// Middleware to check if user is logged in
// Gets the token from cookie and verifies it
const authenticateToken = (req, res, next) => {
  const { token } = req.cookies;

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  // Check if token is valid
  jwt.verify(token, process.env.JWT_SECRET || 'fasefraw4r5r3wq45wdfgw34twdfg', (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    // Add user info to the request so routes can use it
    req.user = user;
    next();
  });
};

// GET /api/properties - Get all properties with search and filtering
router.get('/', async (req, res) => {
  try {
    const {
      city,
      country,
      minPrice,
      maxPrice,
      guests,
      propertyType,
      amenities,
      sortBy,
      limit = 20,
      offset = 0
    } = req.query;

    const searchParams = {
      city,
      country,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      guests: guests ? parseInt(guests) : undefined,
      propertyType,
      amenities: amenities ? amenities.split(',') : undefined,
      sortBy,
      limit: parseInt(limit),
      offset: parseInt(offset)
    };

    const properties = await Property.search(searchParams);
    res.json({
      success: true,
      data: properties,
      count: properties.length
    });
  } catch (error) {
    console.error('Error fetching properties:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch properties',
      details: error.message 
    });
  }
});

// Get all properties owned by the logged-in host
// MUST be before /:id route or Express will match /:id first!
router.get('/my-listings', authenticateToken, async (req, res) => {
  try {
    console.log(' /my-listings route matched for user:', req.user.id);
    const properties = await Property.findByOwner(req.user.id);
    console.log(` Returning ${properties.length} properties`);
    
    res.json({
      success: true,
      data: properties,
      count: properties.length
    });
  } catch (error) {
    console.error(' Error fetching host properties:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch your listings',
      details: error.message,
      code: error.code
    });
  }
});

// Get a single property by ID
// This must come AFTER specific routes like /my-listings
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`🔍 /:id route matched with id: "${id}"`);
    
    // Safety check - make sure we didn't accidentally match a special route name
    if (id === 'my-listings' || id === 'availability' || id === 'images') {
      console.error(` ROUTE CONFLICT: /:id incorrectly matched special route "${id}"`);
      return res.status(404).json({
        success: false,
        error: 'Route not found. Please ensure the server has been restarted with the latest code.'
      });
    }
    
    // Make sure the ID is actually a number (prevents SQL injection)
    const numericId = parseInt(id, 10);
    if (isNaN(numericId) || numericId.toString() !== id) {
      console.log(` Invalid property ID: "${id}" is not numeric`);
      return res.status(400).json({
        success: false,
        error: 'Invalid property ID. Property ID must be a number.'
      });
    }
    
    console.log(` Valid numeric ID: ${numericId}, fetching property...`);
    const property = await Property.findById(numericId);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        error: 'Property not found'
      });
    }

    // Get property images
    const images = await Property.getPropertyImages(id);
    
    // Get property reviews
    const reviews = await Review.findByProperty(id);
    
    // Get property statistics
    const stats = await Review.getPropertyStats(id);

    res.json({
      success: true,
      data: {
        ...property,
        images,
        reviews,
        stats
      }
    });
  } catch (error) {
    console.error('Error fetching property:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch property',
      details: error.message
    });
  }
});

// POST /api/properties - Create new property (authenticated)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const propertyData = {
      ...req.body,
      owner_id: req.user.id
    };

    // Validate required fields
    const requiredFields = ['title', 'description', 'address', 'city', 'country', 'price_per_night', 'property_type'];
    for (const field of requiredFields) {
      if (!propertyData[field]) {
        return res.status(400).json({
          success: false,
          error: `${field} is required`
        });
      }
    }

    console.log('Received property data:', {
      ...propertyData,
      owner_id: propertyData.owner_id
    });
    
    const property = await Property.create(propertyData);
    
    console.log('Property created with ID:', property.id);
    
    res.status(201).json({
      success: true,
      message: 'Property created successfully',
      data: property
    });
  } catch (error) {
    console.error('Error creating property:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      error: 'Failed to create property',
      details: error.message,
      code: error.code
    });
  }
});

// PUT /api/properties/:id - Update property (authenticated, owner only)
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if property exists and user is the owner
    const existingProperty = await Property.findById(id);
    if (!existingProperty) {
      return res.status(404).json({
        success: false,
        error: 'Property not found'
      });
    }

    if (existingProperty.owner_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized: You can only update your own properties'
      });
    }

    const updatedProperty = await Property.update(id, req.body);
    
    res.json({
      success: true,
      message: 'Property updated successfully',
      data: updatedProperty
    });
  } catch (error) {
    console.error('Error updating property:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update property',
      details: error.message
    });
  }
});

// DELETE /api/properties/:id - Delete property (authenticated, owner only)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if property exists and user is the owner
    const existingProperty = await Property.findById(id);
    if (!existingProperty) {
      return res.status(404).json({
        success: false,
        error: 'Property not found'
      });
    }

    if (existingProperty.owner_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized: You can only delete your own properties'
      });
    }

    await Property.delete(id);
    
    res.json({
      success: true,
      message: 'Property deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting property:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete property',
      details: error.message
    });
  }
});

// GET /api/properties/:id/availability - Get property availability
router.get('/:id/availability', async (req, res) => {
  try {
    const { id } = req.params;
    const bookedDates = await Booking.getBookedDates(id);
    
    res.json({
      success: true,
      data: bookedDates
    });
  } catch (error) {
    console.error('Error fetching availability:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch availability',
      details: error.message
    });
  }
});

// POST /api/properties/:id/images - Add property image (authenticated, owner only)
router.post('/:id/images', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if property exists and user is the owner
    const existingProperty = await Property.findById(id);
    if (!existingProperty) {
      return res.status(404).json({
        success: false,
        error: 'Property not found'
      });
    }

    if (existingProperty.owner_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized: You can only add images to your own properties'
      });
    }

    const imageData = {
      ...req.body,
      property_id: id
    };

    const image = await Property.addPropertyImage(imageData);
    
    res.status(201).json({
      success: true,
      message: 'Image added successfully',
      data: image
    });
  } catch (error) {
    console.error('Error adding property image:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add image',
      details: error.message
    });
  }
});

module.exports = router;
