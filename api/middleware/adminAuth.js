const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware to verify JWT token and check if user is admin
const authenticateToken = (req, res, next) => {
  const { token } = req.cookies;

  if (!token) {
    return res.status(401).json({ 
      success: false,
      error: 'Access token required' 
    });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'fasefraw4r5r3wq45wdfgw34twdfg', async (err, userData) => {
    if (err) {
      return res.status(403).json({ 
        success: false,
        error: 'Invalid or expired token' 
      });
    }
    
    // Get full user data from database to check role
    try {
      const user = await User.findById(userData.id);
      if (!user) {
        return res.status(404).json({ 
          success: false,
          error: 'User not found' 
        });
      }
      
      req.user = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role || 'user'
      };
      
      next();
    } catch (error) {
      console.error('Error fetching user:', error);
      return res.status(500).json({ 
        success: false,
        error: 'Internal server error' 
      });
    }
  });
};

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ 
      success: false,
      error: 'Authentication required' 
    });
  }
  
  if (req.user.role !== 'admin') {
    return res.status(403).json({ 
      success: false,
      error: 'Admin access required' 
    });
  }
  
  next();
};

module.exports = {
  authenticateToken,
  isAdmin
};
