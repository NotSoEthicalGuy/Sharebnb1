import { gql } from '@apollo/client';

// Query for property analytics
export const GET_PROPERTY_ANALYTICS = gql`
  query GetPropertyAnalytics($propertyId: Int) {
    propertyAnalytics(propertyId: $propertyId) {
      totalProperties
      totalBookings
      totalRevenue
      averageRating
      topProperties {
        propertyId
        propertyTitle
        totalBookings
        totalRevenue
        averageRating
        occupancyRate
        views
      }
      bookingsByMonth {
        month
        count
        revenue
      }
    }
  }
`;

// Query for advanced property search using GraphQL
export const SEARCH_PROPERTIES = gql`
  query SearchProperties(
    $city: String
    $country: String
    $minPrice: Float
    $maxPrice: Float
    $guests: Int
    $limit: Int
    $offset: Int
  ) {
    searchProperties(
      city: $city
      country: $country
      minPrice: $minPrice
      maxPrice: $maxPrice
      guests: $guests
      limit: $limit
      offset: $offset
    ) {
      propertyId
      propertyTitle
      totalBookings
      totalRevenue
      averageRating
      occupancyRate
      views
    }
  }
`;

