// Main server file - handles authentication and connects all routes

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('./models/User.js');
const cookieParser = require('cookie-parser');
const path = require('path');

// Import all route files
const userRoutes = require('./src/routes/userRoutes');
const propertyRoutes = require('./src/routes/propertyRoutes');
const bookingRoutes = require('./src/routes/bookingRoutes');
const reviewRoutes = require('./src/routes/reviewRoutes');
const adminRoutes = require('./src/routes/adminRoutes');

require('dotenv').config();
const app = express();

// Setup for password hashing and JWT tokens
const bcryptSalt = bcrypt.genSaltSync(10);
const jwtSecret = process.env.JWT_SECRET || 'fasefraw4r5r3wq45wdfgw34twdfg';

// Middleware setup
app.use(express.json({ limit: '10mb' })); // Allow JSON requests up to 10MB
app.use(express.urlencoded({ extended: true, limit: '10mb' })); // Allow form data
app.use(cookieParser()); // Parse cookies from requests
app.use(cors({
  credentials: true, // Allow cookies to be sent
  origin: 'http://localhost:5173', // Frontend URL
}));

// Serve uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Connect all route files
app.use('/api/users', userRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminRoutes);

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ 
    success: true, 
    message: 'ShareBnb API is running!',
    timestamp: new Date().toISOString()
  });
});

// Register a new user
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, phone, bio, is_host } = req.body;
    
    // Check that required fields are provided
    if (!name || !email || !password) {
      return res.status(400).json({ 
        success: false,
        error: 'Name, email, and password are required' 
      });
    }

    // Make sure email is in valid format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid email format' 
      });
    }

    // Password must be at least 6 characters
    if (password.length < 6) {
      return res.status(400).json({ 
        success: false,
        error: 'Password must be at least 6 characters long' 
      });
    }
    
    // Check if email is already taken
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ 
        success: false,
        error: 'User already exists with this email' 
      });
    }
    
    // Hash the password before saving (never store plain passwords!)
    const hashedPassword = bcrypt.hashSync(password, bcryptSalt);
    
    // Create the user in the database
    const newUser = await User.create({
      name, 
      email,
      password: hashedPassword,
      phone,
      bio,
      is_host: is_host || false
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: { 
        id: newUser.id, 
        name: newUser.name, 
        email: newUser.email,
        phone: newUser.phone,
        bio: newUser.bio,
        is_host: newUser.is_host
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Internal server error', 
      details: error.message 
    });
  }
});

// Login user and create session
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ 
        success: false,
        error: 'Email and password are required' 
      });
    }

    // Find the user by email
    const userDoc = await User.findByEmail(email);
    if (userDoc) {
      // Check if password matches
      const passOk = bcrypt.compareSync(password, userDoc.password_hash);
      if (passOk) {
        // Get the role from database (handle case where column might not exist)
        // IMPORTANT: Always get role directly from database, never default to 'user' for admin users
        const userRole = userDoc.role || 'user';
        
        // Log for debugging - CRITICAL for admin debugging
        console.log(`🔐 Login: User ${userDoc.email} - Role from DB: ${userRole}, Is Host: ${userDoc.is_host}`);
        console.log(`📦 Full userDoc from DB:`, {
          id: userDoc.id,
          email: userDoc.email,
          role: userDoc.role,
          roleType: typeof userDoc.role,
          is_host: userDoc.is_host
        });
        
        // Create a JWT token with user info - MUST include role
        const jwtPayload = {
          email: userDoc.email,
          id: userDoc.id,
          name: userDoc.name,
          role: userRole  // CRITICAL: Role must be in JWT
        };
        
        console.log(`🎫 JWT Payload being created:`, jwtPayload);
        
        jwt.sign(jwtPayload, jwtSecret, { expiresIn: '7d' }, (err, token) => {
          if (err) {
            console.error('❌ JWT sign error:', err);
            throw err;
          }
          
          // Prepare response data - MUST include role
          const responseData = {
            id: userDoc.id,
            name: userDoc.name,
            email: userDoc.email,
            phone: userDoc.phone,
            bio: userDoc.bio,
            is_host: userDoc.is_host,
            is_verified: userDoc.is_verified,
            role: userRole  // CRITICAL: Role must be in response
          };
          
          console.log(`✅ Login Response Data:`, responseData);
          console.log(`✅ Role in response: ${responseData.role} (type: ${typeof responseData.role})`);
          
          // Save token in a cookie (httpOnly means JavaScript can't access it - more secure)
          res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
          }).json({
            success: true,
            message: 'Login successful',
            data: responseData
          });
        });
      } else {
        res.status(401).json({ 
          success: false,
          error: 'Invalid credentials' 
        });
      }
    } else {
      res.status(401).json({ 
        success: false,
        error: 'Invalid credentials' 
      });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Internal server error' 
    });
  }
});

// Get the current logged-in user's profile
app.get('/api/profile', (req, res) => {
  const { token } = req.cookies;
  if (token) {
    // Check if the token is valid
    jwt.verify(token, jwtSecret, {}, async (err, userData) => {
      if (err) {
        return res.status(401).json({ 
          success: false,
          error: 'Invalid or expired token' 
        });
      }
      try {
        // Get full user info from database (always fresh, not from JWT)
        const user = await User.findById(userData.id);
        if (user) {
          // Always get role from database, never from JWT
          const userRole = user.role || 'user';
          console.log(`📋 Profile Request: User ${user.email} - Role from DB: ${userRole}, JWT role: ${userData.role || 'not set'}`);
          
          // Ensure role is always included in response
          const profileData = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            bio: user.bio,
            avatar: user.avatar,
            is_host: user.is_host,
            is_verified: user.is_verified,
            role: userRole, // Always include role from database
            created_at: user.created_at
          };
          
          console.log(`✅ Profile Response Data:`, profileData);
          
          res.json({
            success: true,
            data: profileData
          });
        } else {
          res.status(404).json({ 
            success: false,
            error: 'User not found' 
          });
        }
      } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({ 
          success: false,
          error: 'Internal server error' 
        });
      }
    });
  } else {
    // No token means user is not logged in
    res.json({ 
      success: false,
      data: null 
    });
  }
});

// Refresh user token with current role from database
app.post('/api/refresh-token', async (req, res) => {
  const { token } = req.cookies;
  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'No token provided'
    });
  }

  try {
    jwt.verify(token, jwtSecret, {}, async (err, userData) => {
      if (err) {
        return res.status(401).json({
          success: false,
          error: 'Invalid or expired token'
        });
      }

      try {
        // Get fresh user data from database
        const user = await User.findById(userData.id);
        if (!user) {
          return res.status(404).json({
            success: false,
            error: 'User not found'
          });
        }

        const userRole = user.role || 'user';
        console.log(`Token refresh: User ${user.email} - Role: ${userRole}`);

        // Create new JWT with current role
        jwt.sign({
          email: user.email,
          id: user.id,
          name: user.name,
          role: userRole
        }, jwtSecret, { expiresIn: '7d' }, (err, newToken) => {
          if (err) throw err;
          
          // Update cookie with new token
          res.cookie('token', newToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
          }).json({
            success: true,
            message: 'Token refreshed',
            data: {
              id: user.id,
              name: user.name,
              email: user.email,
              phone: user.phone,
              bio: user.bio,
              avatar: user.avatar,
              is_host: user.is_host,
              is_verified: user.is_verified,
              role: userRole
            }
          });
        });
      } catch (error) {
        console.error('Token refresh error:', error);
        res.status(500).json({
          success: false,
          error: 'Internal server error'
        });
      }
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// User Logout
app.post('/api/logout', (req, res) => {
  res.cookie('token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0
  }).json({
    success: true,
    message: 'Logged out successfully'
  });
});

// Update User Profile
app.put('/api/profile', async (req, res) => {
  const { token } = req.cookies;
  if (!token) {
    return res.status(401).json({ 
      success: false,
      error: 'Authentication required' 
    });
  }

  jwt.verify(token, jwtSecret, {}, async (err, userData) => {
    if (err) {
      return res.status(401).json({ 
        success: false,
        error: 'Invalid or expired token' 
      });
    }

    try {
      const { name, phone, bio, is_host } = req.body;
      const updatedUser = await User.update(userData.id, {
        name,
        phone,
        bio,
        is_host
      });

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: updatedUser
      });
    } catch (error) {
      console.error('Profile update error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Failed to update profile' 
      });
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(` ShareBnb API server running on port ${PORT}`);
  console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
});