import { useState, useEffect } from 'react';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { fetchNotifications } from '../store/slices/notificationsSlice';
import axios from 'axios';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorDisplay from '../components/ErrorDisplay';
import { useNavigate } from 'react-router-dom';

export default function HostBookingsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user, isAuthenticated, isReady } = useAppSelector((state) => state.auth);
  const { notifications } = useAppSelector((state) => state.notifications);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    // Wait for auth state to be ready
    if (!isReady) return;

    // Check authentication
    if (!isAuthenticated || !user) {
      navigate('/login');
      return;
    }

    // Only redirect if we're absolutely sure the user is not a host
    // Check explicitly for false (not just falsy) to avoid redirecting when is_host is undefined
    if (user.is_host === false) {
      navigate('/');
      return;
    }
    
    // If is_host is not explicitly true, don't proceed (might still be loading)
    // This prevents premature redirects when user state is still being fetched
    if (user.is_host !== true) {
      return;
    }

    // User is confirmed to be a host - fetch booking requests
    fetchBookingRequests();
    dispatch(fetchNotifications(false));
  }, [user, isAuthenticated, isReady, navigate, dispatch]);

  const fetchBookingRequests = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get all properties owned by user
      const propertiesResponse = await axios.get('/api/properties/my-listings');
      if (!propertiesResponse.data.success) {
        throw new Error('Failed to fetch properties');
      }

      const properties = propertiesResponse.data.data;
      if (properties.length === 0) {
        setBookings([]);
        setLoading(false);
        return;
      }

      // Get all bookings for user's properties
      const allBookings = [];
      for (const property of properties) {
        try {
          const bookingsResponse = await axios.get(`/api/bookings/property/${property.id}`);
          if (bookingsResponse.data.success) {
            const propertyBookings = bookingsResponse.data.data.map(booking => ({
              ...booking,
              property_title: property.title,
              property_image: property.images?.[0]?.image_url,
            }));
            allBookings.push(...propertyBookings);
          }
        } catch (err) {
          console.error(`Error fetching bookings for property ${property.id}:`, err);
        }
      }

      // Filter to show only pending bookings
      const pendingBookings = allBookings.filter(b => b.status === 'pending');
      setBookings(pendingBookings.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
    } catch (err) {
      console.error('Error fetching booking requests:', err);
      setError(err.response?.data?.error || 'Failed to load booking requests');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (bookingId) => {
    try {
      setProcessingId(bookingId);
      setError(null);

      const response = await axios.put(`/api/bookings/accept/${bookingId}`);
      
      if (response.data.success) {
        // Remove from list and refresh
        await fetchBookingRequests();
        dispatch(fetchNotifications(false));
      } else {
        setError(response.data.error || 'Failed to accept booking');
      }
    } catch (err) {
      console.error('Error accepting booking:', err);
      setError(err.response?.data?.error || 'Failed to accept booking');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (bookingId) => {
    if (!window.confirm('Are you sure you want to reject this booking request?')) {
      return;
    }

    try {
      setProcessingId(bookingId);
      setError(null);

      const response = await axios.put(`/api/bookings/reject/${bookingId}`);
      
      if (response.data.success) {
        // Remove from list and refresh
        await fetchBookingRequests();
        dispatch(fetchNotifications(false));
      } else {
        setError(response.data.error || 'Failed to reject booking');
      }
    } catch (err) {
      console.error('Error rejecting booking:', err);
      setError(err.response?.data?.error || 'Failed to reject booking');
    } finally {
      setProcessingId(null);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  if (!isReady) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <LoadingSpinner />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <LoadingSpinner />
      </div>
    );
  }

  // Only redirect if explicitly false, not if undefined/null
  if (user.is_host === false) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <LoadingSpinner />
      </div>
    );
  }

  // If is_host is not true, show loading (might be loading)
  if (user.is_host !== true) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <LoadingSpinner />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Booking Requests</h1>
        <button
          onClick={fetchBookingRequests}
          className="text-primary hover:text-primary-dark font-medium"
        >
          Refresh
        </button>
      </div>

      {error && (
        <ErrorDisplay
          error={error}
          onDismiss={() => setError(null)}
          onRetry={fetchBookingRequests}
        />
      )}

      {bookings.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No pending booking requests</h3>
          <p className="text-gray-500">
            You don't have any pending booking requests at the moment.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {bookings.map((booking) => (
            <div
              key={booking.id}
              className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                {/* Booking Info */}
                <div className="flex space-x-4 flex-1">
                  {booking.property_image && (
                    <img
                      src={booking.property_image}
                      alt={booking.property_title}
                      className="w-24 h-24 object-cover rounded-lg"
                    />
                  )}
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {booking.property_title}
                    </h3>
                    <div className="space-y-1 text-sm text-gray-600">
                      <p>
                        <span className="font-medium">Guest:</span> {booking.guest_name}
                      </p>
                      <p>
                        <span className="font-medium">Email:</span> {booking.guest_email}
                      </p>
                      <p>
                        <span className="font-medium">Check-in:</span> {formatDate(booking.check_in)}
                      </p>
                      <p>
                        <span className="font-medium">Check-out:</span> {formatDate(booking.check_out)}
                      </p>
                      <p>
                        <span className="font-medium">Guests:</span> {booking.guests}
                      </p>
                      {booking.special_requests && (
                        <p className="mt-2">
                          <span className="font-medium">Special Requests:</span>{' '}
                          <span className="italic">{booking.special_requests}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Price and Actions */}
                <div className="flex flex-col items-end space-y-4">
                  <div className="text-right">
                    <p className="text-2xl font-bold text-gray-900">
                      {formatPrice(booking.total_price)}
                    </p>
                    <p className="text-sm text-gray-500">
                      Requested on {formatDate(booking.created_at)}
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => handleReject(booking.id)}
                      disabled={processingId === booking.id}
                      className="px-6 py-2 border border-red-300 text-red-600 rounded-lg font-medium hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {processingId === booking.id ? 'Processing...' : 'Reject'}
                    </button>
                    <button
                      onClick={() => handleAccept(booking.id)}
                      disabled={processingId === booking.id}
                      className="px-6 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {processingId === booking.id ? 'Processing...' : 'Accept'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

