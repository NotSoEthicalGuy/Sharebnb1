import { gql } from '@apollo/client';

// Query for user dashboard data
export const GET_USER_DASHBOARD = gql`
  query GetUserDashboard {
    userDashboard {
      user {
        id
        name
        email
        phone
        bio
        is_host
        is_verified
      }
      bookings {
        id
        property_id
        check_in
        check_out
        total_price
        status
        property {
          id
          title
          city
          price_per_night
          average_rating
        }
      }
      properties {
        id
        title
        city
        price_per_night
        average_rating
      }
      reviews {
        id
        property_id
        rating
        review_text
        property {
          id
          title
          city
        }
      }
      totalBookings
      totalProperties
      totalRevenue
      averageRating
    }
  }
`;

