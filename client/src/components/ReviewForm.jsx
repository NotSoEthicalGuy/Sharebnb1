import { useState, useEffect } from 'react';
import axios from 'axios';
import LoadingSpinner from './LoadingSpinner';

export default function ReviewForm({ bookingId, propertyId, existingReview, onReviewSubmitted }) {
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [reviewText, setReviewText] = useState(existingReview?.review_text || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    if (existingReview) {
      setRating(existingReview.rating);
      setReviewText(existingReview.review_text || '');
    }
  }, [existingReview]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (rating < 0 || rating > 5) {
      setError('Please select a rating (0-5 stars)');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      if (existingReview) {
        // Update existing review
        const response = await axios.put(`/api/reviews/${existingReview.id}`, {
          rating,
          review_text: reviewText,
        });

        if (response.data.success) {
          setSuccess('Review updated successfully!');
          if (onReviewSubmitted) {
            onReviewSubmitted(response.data.data);
          }
        } else {
          setError(response.data.error || 'Failed to update review');
        }
      } else {
        // Create new review
        const response = await axios.post('/api/reviews', {
          property_id: propertyId,
          booking_id: bookingId,
          rating,
          review_text: reviewText,
        });

        if (response.data.success) {
          setSuccess('Review submitted successfully!');
          if (onReviewSubmitted) {
            onReviewSubmitted(response.data.data);
          }
          // Reset form
          setRating(0);
          setReviewText('');
        } else {
          setError(response.data.error || 'Failed to submit review');
        }
      }
    } catch (err) {
      console.error('Error submitting review:', err);
      setError(err.response?.data?.error || 'Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  const renderStars = () => {
    return (
      <div className="flex items-center space-x-1">
        <button
          type="button"
          onClick={() => setRating(0)}
          className={`px-2 py-1 text-xs rounded ${
            rating === 0 
              ? 'bg-red-100 text-red-700' 
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          } transition-colors`}
        >
          0
        </button>
        {Array.from({ length: 5 }, (_, i) => {
          const starValue = i + 1;
          const isFilled = starValue <= (hoveredRating || rating);
          
          return (
            <button
              key={i}
              type="button"
              onClick={() => setRating(starValue)}
              onMouseEnter={() => setHoveredRating(starValue)}
              onMouseLeave={() => setHoveredRating(0)}
              className="focus:outline-none transition-colors"
            >
              <svg
                className={`w-8 h-8 ${
                  isFilled ? 'text-yellow-400' : 'text-gray-300'
                } hover:text-yellow-400 transition-colors`}
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} className="bg-gray-50 rounded-lg p-6 space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">
        {existingReview ? 'Edit Your Review' : 'Write a Review'}
      </h3>

      {/* Star Rating */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Rating *
        </label>
        <div className="flex items-center space-x-1">
          {renderStars()}
          <span className="ml-3 text-sm text-gray-600">
            {rating > 0 ? `${rating} out of 5 stars` : rating === 0 ? '0 stars selected' : 'Select a rating (0-5 stars)'}
          </span>
        </div>
      </div>

      {/* Review Text */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Your Review
        </label>
        <textarea
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          rows={4}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          placeholder="Share your experience with this property..."
        />
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-green-800 text-sm">{success}</p>
        </div>
      )}

      {/* Submit Button */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading || rating < 0}
          className="bg-teal-500 text-white px-6 py-2 rounded-lg font-medium hover:bg-teal-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
        >
          {loading && <LoadingSpinner size="small" className="mr-2" />}
          {loading
            ? existingReview
              ? 'Updating...'
              : 'Submitting...'
            : existingReview
            ? 'Update Review'
            : 'Submit Review'}
        </button>
      </div>
    </form>
  );
}

