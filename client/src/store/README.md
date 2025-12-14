# Redux Store Structure

This project uses Redux Toolkit for state management (25% of state as per requirements).

## Store Structure

### 1. Auth Slice (`authSlice.js`)
- **Purpose**: User authentication state
- **State**: `user`, `isAuthenticated`, `isLoading`, `isReady`, `error`
- **Actions**: 
  - `fetchUserProfile()` - Async thunk to get current user
  - `loginUser(credentials)` - Async thunk for login
  - `logoutUser()` - Async thunk for logout
  - `setUser(user)` - Set user directly
  - `clearError()` - Clear error state

### 2. Search Slice (`searchSlice.js`)
- **Purpose**: Property search filters
- **State**: `city`, `country`, `minPrice`, `maxPrice`, `guests`, `propertyType`, `amenities`, `sortBy`, `limit`, `offset`
- **Actions**:
  - `setSearchFilters(filters)` - Set multiple filters at once
  - `setCity(city)`, `setCountry(country)`, etc. - Set individual filters
  - `resetFilters()` - Reset all filters to default

### 3. Favorites Slice (`favoritesSlice.js`)
- **Purpose**: User's favorite properties (wishlist)
- **State**: `favorites` (array of property IDs)
- **Actions**:
  - `addToFavorites(propertyId)`
  - `removeFromFavorites(propertyId)`
  - `toggleFavorite(propertyId)`
  - `setFavorites(favorites)`
  - `clearFavorites()`

### 4. UI Slice (`uiSlice.js`)
- **Purpose**: Global UI state (notifications, modals, loading)
- **State**: `notifications`, `isModalOpen`, `modalType`, `isLoading`, `loadingMessage`
- **Actions**:
  - `addNotification(notification)`
  - `removeNotification(id)`
  - `clearNotifications()`
  - `openModal(type)`
  - `closeModal()`
  - `setLoading({isLoading, message})`

## Usage Examples

### Using Redux in Components

```javascript
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { loginUser } from '../store/slices/authSlice';
import { setCity } from '../store/slices/searchSlice';

function MyComponent() {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const searchCity = useAppSelector((state) => state.search.city);

  const handleLogin = async () => {
    try {
      await dispatch(loginUser({ email, password })).unwrap();
      // Login successful
    } catch (error) {
      // Handle error
    }
  };

  const handleCityChange = (city) => {
    dispatch(setCity(city));
  };

  return (
    <div>
      {isAuthenticated ? <p>Welcome, {user.name}</p> : <p>Please login</p>}
    </div>
  );
}
```

## What's in Redux (25% of state)

✅ **In Redux:**
- User authentication state
- Property search filters
- Favorites/wishlist
- Global UI state (notifications, modals)

❌ **NOT in Redux (75% - Local State):**
- Form inputs
- Component-specific UI state
- Temporary data
- Property listings (fetched data)
- Individual property details

