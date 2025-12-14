import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// Async thunk to fetch user profile
export const fetchUserProfile = createAsyncThunk(
  'auth/fetchUserProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get('/api/profile');
      console.log('📡 Profile API Response:', {
        success: response.data?.success,
        hasData: !!response.data?.data,
        role: response.data?.data?.role,
        isBanned: response.data?.data?.is_banned,
        fullResponse: response.data
      });

      if (response.data && response.data.success === true && response.data.data) {
        const userData = response.data.data;

        // Check if user is banned
        if (userData.is_banned) {
          console.warn('🚫 User is banned:', userData.ban_reason);
          return rejectWithValue({
            message: 'Your account has been suspended. Contact support for more information.',
            banReason: userData.ban_reason,
            bannedAt: userData.banned_at
          });
        }

        // Ensure role is always included
        if (!userData.role) {
          console.warn('⚠️ Profile response missing role field!');
        }
        console.log('✅ Profile data extracted:', {
          id: userData.id,
          email: userData.email,
          role: userData.role || 'MISSING',
          isBanned: userData.is_banned || false,
          hasRole: !!userData.role
        });
        return userData;
      }
      console.warn('⚠️ Profile response missing data or unsuccessful');
      return null;
    } catch (error) {
      console.error('❌ Profile fetch error:', error);
      return rejectWithValue(error.response?.data || 'Failed to fetch profile');
    }
  }
);

// Async thunk for login
export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await axios.post('/api/login', credentials);
      if (response.data && response.data.success) {
        const userData = response.data.data;

        // Check if user is banned
        if (userData.is_banned) {
          return rejectWithValue({
            message: 'Your account has been suspended. Contact support for more information.',
            banReason: userData.ban_reason,
            bannedAt: userData.banned_at
          });
        }

        // Return full response including token
        return {
          ...userData,
          token: response.data.token
        };
      }
      return rejectWithValue('Login failed');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Login failed');
    }
  }
);

// Async thunk for logout
export const logoutUser = createAsyncThunk(
  'auth/logoutUser',
  async (_, { rejectWithValue }) => {
    try {
      await axios.post('/api/logout');
      // Clear token from localStorage
      localStorage.removeItem('token');
      console.log('✅ JWT token removed from localStorage');
      return null;
    } catch (error) {
      // Even if logout API fails, clear local data
      localStorage.removeItem('token');
      return rejectWithValue('Logout failed');
    }
  }
);

// Async thunk to refresh token with current role
export const refreshToken = createAsyncThunk(
  'auth/refreshToken',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.post('/api/refresh-token');
      if (response.data && response.data.success) {
        return response.data.data;
      }
      return rejectWithValue('Token refresh failed');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Token refresh failed');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    isReady: false,
    error: null,
  },
  reducers: {
    setUser: (state, action) => {
      state.user = action.payload;
      state.isAuthenticated = !!action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  selectors: {
    isAdmin: (state) => state.user?.role === 'admin',
  },
  extraReducers: (builder) => {
    builder
      // Fetch user profile
      .addCase(fetchUserProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchUserProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isReady = true;
        // Only update user if we got valid data - don't overwrite with null
        if (action.payload) {
          // Merge with existing user data to preserve any fields that might be missing
          state.user = {
            ...state.user,
            ...action.payload,
            // Ensure role is always preserved
            role: action.payload.role || state.user?.role || 'user'
          };
          state.isAuthenticated = true;
          // Debug logging
          console.log('✅ User profile loaded:', {
            id: action.payload.id,
            email: action.payload.email,
            role: action.payload.role || state.user?.role,
            is_host: action.payload.is_host,
            previousRole: state.user?.role,
            newRole: action.payload.role
          });
        } else {
          // If profile fetch returns null but user is already logged in, don't clear them
          if (state.user && state.isAuthenticated) {
            console.warn('⚠️ Profile fetch returned null, but user is already logged in. Keeping existing user data.');
            // Keep existing user data
          } else {
            // Only clear if we're not already logged in
            state.user = null;
            state.isAuthenticated = false;
          }
        }
      })
      .addCase(fetchUserProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.isReady = true;
        state.user = null;
        state.isAuthenticated = false;
        state.error = action.payload;
      })
      // Login
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.error = null;
        // Debug logging
        if (action.payload) {
          // Extract token before removing it from userData
          const { token, ...userDataWithoutToken } = action.payload;

          // Ensure role is always set, default to 'user' if missing
          const userData = {
            ...userDataWithoutToken,
            role: userDataWithoutToken.role || 'user'
          };
          state.user = userData;
          state.isAuthenticated = true;

          // Store token in localStorage for Socket.IO authentication
          if (token) {
            localStorage.setItem('token', token);
            console.log('✅ JWT token stored in localStorage for Socket.IO');
          } else {
            console.warn('⚠️ WARNING: No token received in login response!');
          }

          console.log('✅ User logged in - Redux state updated:', {
            id: userData.id,
            email: userData.email,
            role: userData.role,
            is_host: userData.is_host,
            hasToken: !!token
          });

          // Warn if role is missing from backend response
          if (!userData.role) {
            console.warn('⚠️ WARNING: User role is missing from login response! Defaulting to "user".');
          } else {
            console.log(`✅ Role confirmed in Redux state: ${userData.role}`);
          }
        } else {
          state.user = null;
          state.isAuthenticated = false;
          console.error('❌ Login response missing user data!');
        }
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.error = action.payload;
      })
      // Logout
      .addCase(logoutUser.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.isLoading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Refresh token
      .addCase(refreshToken.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(refreshToken.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.error = null;
        if (action.payload) {
          console.log('Token refreshed - User role:', action.payload.role);
        }
      })
      .addCase(refreshToken.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const { setUser, clearError } = authSlice.actions;
export default authSlice.reducer;

