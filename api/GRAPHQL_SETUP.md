# GraphQL Setup Guide

## Overview

GraphQL has been implemented for **25% of API calls** as per project requirements. It's used for complex queries that benefit from GraphQL's flexibility.

## Backend Setup

### GraphQL Module
- Location: `api/src/graphql/graphql.module.ts`
- Endpoint: `http://localhost:4000/graphql`
- Playground: Available at the same URL

### Available Queries

#### 1. `userDashboard`
Get comprehensive user dashboard data in a single query.

**Query:**
```graphql
query GetUserDashboard {
  userDashboard {
    user {
      id
      name
      email
      is_host
    }
    bookings {
      id
      total_price
      property {
        title
        city
      }
    }
    properties {
      id
      title
      price_per_night
    }
    totalBookings
    totalRevenue
  }
}
```

#### 2. `propertyAnalytics`
Get detailed analytics for properties (host only).

**Query:**
```graphql
query GetPropertyAnalytics($propertyId: Int) {
  propertyAnalytics(propertyId: $propertyId) {
    totalProperties
    totalBookings
    totalRevenue
    topProperties {
      propertyTitle
      totalBookings
      totalRevenue
    }
    bookingsByMonth {
      month
      count
      revenue
    }
  }
}
```

#### 3. `searchProperties`
Advanced property search with analytics.

**Query:**
```graphql
query SearchProperties($city: String, $minPrice: Float) {
  searchProperties(city: $city, minPrice: $minPrice) {
    propertyId
    propertyTitle
    totalBookings
    averageRating
  }
}
```

## Frontend Setup

### Apollo Client
- Location: `client/src/graphql/apollo-client.js`
- Configured to use cookies for authentication
- Automatically included in the app via `ApolloProvider`

### Using GraphQL in Components

```javascript
import { useQuery } from '@apollo/client';
import { GET_USER_DASHBOARD } from '../graphql/queries/dashboard.queries';

function MyComponent() {
  const { loading, error, data } = useQuery(GET_USER_DASHBOARD);
  
  if (loading) return <Loading />;
  if (error) return <Error />;
  
  const dashboard = data.userDashboard;
  // Use data...
}
```

## Testing GraphQL

1. Start the backend server
2. Open GraphQL Playground: `http://localhost:4000/graphql`
3. Test queries in the playground
4. Use the dashboard page in the frontend to see GraphQL in action

## Authentication

GraphQL queries use the same JWT authentication as REST endpoints. The token is sent via cookies automatically.

## What Uses GraphQL (25%)

- ✅ User dashboard (complex nested data)
- ✅ Property analytics (aggregations)
- ✅ Advanced property search

## What Uses REST (75%)

- ✅ Authentication endpoints
- ✅ CRUD operations
- ✅ Simple queries
- ✅ File uploads

