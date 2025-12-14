import { useState } from 'react';
import { Link } from 'react-router-dom';
import PropertyCalendar from './PropertyCalendar';

/**
 * HostPropertyCard Component
 * 
 * A property card specifically designed for hosts in the dashboard.
 * Includes a "View Calendar" button that opens a calendar modal showing property availability.
 */
export default function HostPropertyCard({ property }) {
  const [showCalendar, setShowCalendar] = useState(false);
  const [imageError, setImageError] = useState(false);
  
  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  const formatRating = (rating) => {
    if (!rating) return 'New';
    return parseFloat(rating).toFixed(1);
  };

  const getPropertyTypeIcon = (type) => {
    const icons = {
      'apartment': '🏢',
      'house': '🏠',
      'condo': '🏘️',
      'villa': '🏰',
      'studio': '🏠',
      'loft': '🏢',
      'townhouse': '🏘️',
      'cabin': '🏕️',
      'other': '🏠'
    };
    return icons[type?.toLowerCase()] || icons.other;
  };

  return (
    <>
      <div className="group bg-white rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden">
        {/* Image Container */}
        <div className="relative aspect-[4/3] overflow-hidden">
          {!imageError && property.images && property.images.length > 0 ? (
            <img
              src={property.images[0].image_url}
              alt={property.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="w-full h-full bg-gray-200 flex items-center justify-center">
              <div className="text-6xl text-gray-400">
                {getPropertyTypeIcon(property.property_type)}
              </div>
            </div>
          )}
          
          {/* Price Badge */}
          <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-1">
            <span className="font-semibold text-gray-900">
              {formatPrice(property.price_per_night)}
              <span className="text-sm text-gray-600">/night</span>
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          {/* Location */}
          <div className="flex items-center text-sm text-gray-600 mb-2">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="truncate">{property.city}, {property.country}</span>
          </div>

          {/* Title */}
          <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
            {property.title}
          </h3>

          {/* Property Details */}
          <div className="flex items-center text-sm text-gray-600 mb-3">
            {property.max_guests && (
              <span className="flex items-center mr-4">
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                {property.max_guests} {property.max_guests === 1 ? 'guest' : 'guests'}
              </span>
            )}
            {property.bedrooms && (
              <span className="flex items-center mr-4">
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5a2 2 0 012-2h4a2 2 0 012 2v2H8V5z" />
                </svg>
                {property.bedrooms} {property.bedrooms === 1 ? 'bedroom' : 'bedrooms'}
              </span>
            )}
            {property.bathrooms && (
              <span className="flex items-center">
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
                </svg>
                {property.bathrooms} {property.bathrooms === 1 ? 'bathroom' : 'bathrooms'}
              </span>
            )}
          </div>

          {/* Rating */}
          {property.average_rating && (
            <div className="flex items-center mb-3">
              <svg className="w-4 h-4 text-yellow-400 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span className="text-sm font-medium text-gray-900">
                {formatRating(property.average_rating)}
              </span>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 mt-4">
            <Link
              to={`/properties/${property.id}`}
              className="flex-1 bg-teal-500 text-white px-4 py-2 rounded-lg font-medium hover:bg-teal-600 transition-colors text-center text-sm"
            >
              View Details
            </Link>
            <button
              onClick={() => setShowCalendar(true)}
              className="flex-1 bg-blue-500 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-600 transition-colors text-sm flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              View Calendar
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Modal */}
      {showCalendar && (
        <PropertyCalendar
          property={property}
          onClose={() => setShowCalendar(false)}
        />
      )}
    </>
  );
}

