import { createSlice } from '@reduxjs/toolkit';

const searchSlice = createSlice({
  name: 'search',
  initialState: {
    city: '',
    country: '',
    minPrice: '',
    maxPrice: '',
    guests: '',
    propertyType: '',
    amenities: [],
    sortBy: 'newest', // 'newest', 'price_low', 'price_high', 'rating'
    limit: 20,
    offset: 0,
  },
  reducers: {
    setSearchFilters: (state, action) => {
      return {
        ...state,
        ...action.payload,
      };
    },
    setCity: (state, action) => {
      state.city = action.payload;
      state.offset = 0; // Reset pagination when filter changes
    },
    setCountry: (state, action) => {
      state.country = action.payload;
      state.offset = 0;
    },
    setPriceRange: (state, action) => {
      state.minPrice = action.payload.minPrice || '';
      state.maxPrice = action.payload.maxPrice || '';
      state.offset = 0;
    },
    setGuests: (state, action) => {
      state.guests = action.payload;
      state.offset = 0;
    },
    setPropertyType: (state, action) => {
      state.propertyType = action.payload;
      state.offset = 0;
    },
    setAmenities: (state, action) => {
      state.amenities = action.payload;
      state.offset = 0;
    },
    setSortBy: (state, action) => {
      state.sortBy = action.payload;
      state.offset = 0;
    },
    setPagination: (state, action) => {
      state.limit = action.payload.limit || state.limit;
      state.offset = action.payload.offset || 0;
    },
    resetFilters: (state) => {
      return {
        city: '',
        country: '',
        minPrice: '',
        maxPrice: '',
        guests: '',
        propertyType: '',
        amenities: [],
        sortBy: 'newest',
        limit: 20,
        offset: 0,
      };
    },
  },
});

export const {
  setSearchFilters,
  setCity,
  setCountry,
  setPriceRange,
  setGuests,
  setPropertyType,
  setAmenities,
  setSortBy,
  setPagination,
  resetFilters,
} = searchSlice.actions;

export default searchSlice.reducer;

