import { useQuery } from '@apollo/client';
import { GET_PROPERTY_ANALYTICS } from '../graphql/queries/analytics.queries';
import LoadingSpinner from './LoadingSpinner';

export default function AnalyticsWidget({ propertyId }) {
  const { loading, error, data } = useQuery(GET_PROPERTY_ANALYTICS, {
    variables: { propertyId: propertyId || null },
    skip: !propertyId, // Skip if no propertyId provided
  });

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[200px]">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">Error loading analytics: {error.message}</p>
      </div>
    );
  }

  const analytics = data?.propertyAnalytics;

  if (!analytics) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-xl font-semibold text-gray-900 mb-4">Analytics</h3>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div>
          <p className="text-sm text-gray-500">Total Properties</p>
          <p className="text-2xl font-bold text-gray-900">{analytics.totalProperties}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Total Bookings</p>
          <p className="text-2xl font-bold text-gray-900">{analytics.totalBookings}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Total Revenue</p>
          <p className="text-2xl font-bold text-gray-900">
            ${analytics.totalRevenue.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Avg Rating</p>
          <p className="text-2xl font-bold text-gray-900">
            {analytics.averageRating.toFixed(1)} ⭐
          </p>
        </div>
      </div>

      {analytics.topProperties && analytics.topProperties.length > 0 && (
        <div>
          <h4 className="text-lg font-medium text-gray-900 mb-3">Top Properties</h4>
          <div className="space-y-2">
            {analytics.topProperties.map((property) => (
              <div
                key={property.propertyId}
                className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
              >
                <div>
                  <p className="font-medium text-gray-900">{property.propertyTitle}</p>
                  <p className="text-sm text-gray-500">
                    {property.totalBookings} bookings • ${property.totalRevenue.toFixed(2)} revenue
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">
                    ⭐ {property.averageRating.toFixed(1)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {analytics.bookingsByMonth && analytics.bookingsByMonth.length > 0 && (
        <div className="mt-6">
          <h4 className="text-lg font-medium text-gray-900 mb-3">Bookings by Month</h4>
          <div className="space-y-2">
            {analytics.bookingsByMonth.map((month, index) => (
              <div
                key={index}
                className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
              >
                <p className="font-medium text-gray-900">{month.month}</p>
                <div className="flex gap-4">
                  <span className="text-sm text-gray-600">{month.count} bookings</span>
                  <span className="text-sm font-semibold text-gray-900">
                    ${month.revenue.toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

