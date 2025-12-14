import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAppSelector } from '../store/hooks';
import ReviewForm from './ReviewForm';

export default function ReviewSection({ propertyId, reviews: initialReviews }) {
  const [reviews, setReviews] = useState(initialReviews || []);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [userBooking, setUserBooking] = useState(null);
  const [userReview, setUserReview] = useState(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (propertyId) {
      fetchReviews();
      fetchStats();
      if (user) {
        fetchUserBooking();
      }
    }
  }, [propertyId, user]);

  const fetchReviews = async () => {
    try {
      const response = await axios.get(`/api/reviews/property/${propertyId}`);
      if (response.data.success) {
        setReviews(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get(`/api/reviews/property/${propertyId}/stats`);
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching review stats:', error);
    }
  };

  const fetchUserBooking = async () => {
    try {
      const response = await axios.get('/api/bookings');
      if (response.data.success) {
        // Find a completed/confirmed booking for this property
        const booking = response.data.data.find(
          b => b.property_id === propertyId && 
               (b.status === 'confirmed' || b.status === 'completed')
        );
        if (booking) {
          setUserBooking(booking);
          // Check if review exists
          if (booking.review_id) {
            setUserReview({
              id: booking.review_id,
              rating: booking.review_rating,
              review_text: booking.review_text
            });
          }
        }
      }
    } catch (error) {
      console.error('Error fetching user booking:', error);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <svg
        key={i}
        className={`w-4 h-4 ${i < rating ? 'text-yellow-400' : 'text-gray-300'}`}
        fill="currentColor"
        viewBox="0 0 20 20"
      >
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
    ));
  };

  const displayedReviews = showAll ? reviews : reviews.slice(0, 3);

  if (!reviews || reviews.length === 0) {
    return (
      <div className="border-t border-gray-200 pt-6">
        <h2 className="text-xl font-semibold mb-4">Reviews</h2>
        <p className="text-gray-600">No reviews yet. Be the first to review this property!</p>
      </div>
    );
  }

  return (
    <div className="border-t border-gray-200 pt-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">
          Reviews ({reviews.length})
        </h2>
        {userBooking && !showReviewForm && (
          <button
            onClick={() => setShowReviewForm(true)}
            className="bg-teal-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-teal-600 transition-colors"
          >
            {userReview ? 'Edit Your Review' : 'Write a Review'}
          </button>
        )}
      </div>

      {/* User Review Form */}
      {userBooking && showReviewForm && (
        <div className="mb-6">
          <ReviewForm
            bookingId={userBooking.id}
            propertyId={propertyId}
            existingReview={userReview}
            onReviewSubmitted={(review) => {
              setUserReview(review);
              setShowReviewForm(false);
              fetchReviews(); // Refresh reviews
              fetchStats(); // Refresh stats
            }}
          />
        </div>
      )}

      {/* Review Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="flex items-center">
            <div className="text-4xl font-bold mr-4">
              {parseFloat(stats.average_rating || 0).toFixed(1)}
            </div>
            <div>
              <div className="flex items-center mb-1">
                {renderStars(Math.round(stats.average_rating || 0))}
              </div>
              <p className="text-sm text-gray-600">
                Based on {stats.total_reviews} {stats.total_reviews === 1 ? 'review' : 'reviews'}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map(rating => {
              const count = stats[`${rating}_star`] || 0;
              const percentage = stats.total_reviews > 0 ? (count / stats.total_reviews) * 100 : 0;
              
              return (
                <div key={rating} className="flex items-center">
                  <span className="text-sm w-8">{rating}</span>
                  <svg className="w-4 h-4 text-yellow-400 mx-2" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  <div className="flex-1 bg-gray-200 rounded-full h-2 mx-2">
                    <div
                      className="bg-yellow-400 h-2 rounded-full"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="text-sm text-gray-600 w-8">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Reviews List */}
      <div className="space-y-6">
        {displayedReviews.map((review) => (
          <div key={review.id} className="border-b border-gray-100 pb-6 last:border-b-0">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center">
                <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center mr-3">
                  {review.reviewer_avatar ? (
                    <img
                      src={review.reviewer_avatar}
                      alt={review.reviewer_name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <svg className="w-6 h-6 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">{review.reviewer_name}</h4>
                  <div className="flex items-center">
                    {renderStars(review.rating)}
                    <span className="text-sm text-gray-600 ml-2">
                      {formatDate(review.created_at)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            {review.review_text && (
              <p className="text-gray-700 leading-relaxed">{review.review_text}</p>
            )}
          </div>
        ))}
      </div>

      {/* Show More/Less Button */}
      {reviews.length > 3 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="mt-4 text-primary hover:text-primary-dark font-medium"
        >
          {showAll ? 'Show less' : `Show all ${reviews.length} reviews`}
        </button>
      )}
    </div>
  );
}
