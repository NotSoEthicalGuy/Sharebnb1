import { useState, useEffect } from 'react';
import axios from 'axios';
import LoadingSpinner from './LoadingSpinner';

// Expanded elegant color palette for different reservations - each reservation gets a unique color
const RESERVATION_COLORS = [
  { bg: 'bg-blue-50', border: 'border-blue-500', text: 'text-blue-900', accent: 'bg-blue-100', name: 'Blue' },
  { bg: 'bg-emerald-50', border: 'border-emerald-500', text: 'text-emerald-900', accent: 'bg-emerald-100', name: 'Emerald' },
  { bg: 'bg-amber-50', border: 'border-amber-500', text: 'text-amber-900', accent: 'bg-amber-100', name: 'Amber' },
  { bg: 'bg-rose-50', border: 'border-rose-500', text: 'text-rose-900', accent: 'bg-rose-100', name: 'Rose' },
  { bg: 'bg-violet-50', border: 'border-violet-500', text: 'text-violet-900', accent: 'bg-violet-100', name: 'Violet' },
  { bg: 'bg-teal-50', border: 'border-teal-500', text: 'text-teal-900', accent: 'bg-teal-100', name: 'Teal' },
  { bg: 'bg-indigo-50', border: 'border-indigo-500', text: 'text-indigo-900', accent: 'bg-indigo-100', name: 'Indigo' },
  { bg: 'bg-cyan-50', border: 'border-cyan-500', text: 'text-cyan-900', accent: 'bg-cyan-100', name: 'Cyan' },
  { bg: 'bg-pink-50', border: 'border-pink-500', text: 'text-pink-900', accent: 'bg-pink-100', name: 'Pink' },
  { bg: 'bg-orange-50', border: 'border-orange-500', text: 'text-orange-900', accent: 'bg-orange-100', name: 'Orange' },
  { bg: 'bg-lime-50', border: 'border-lime-500', text: 'text-lime-900', accent: 'bg-lime-100', name: 'Lime' },
  { bg: 'bg-fuchsia-50', border: 'border-fuchsia-500', text: 'text-fuchsia-900', accent: 'bg-fuchsia-100', name: 'Fuchsia' },
  { bg: 'bg-sky-50', border: 'border-sky-500', text: 'text-sky-900', accent: 'bg-sky-100', name: 'Sky' },
  { bg: 'bg-purple-50', border: 'border-purple-500', text: 'text-purple-900', accent: 'bg-purple-100', name: 'Purple' },
  { bg: 'bg-green-50', border: 'border-green-500', text: 'text-green-900', accent: 'bg-green-100', name: 'Green' },
  { bg: 'bg-red-50', border: 'border-red-500', text: 'text-red-900', accent: 'bg-red-100', name: 'Red' },
];

// Function to assign a unique color to each reservation based on booking ID
const getColorForBooking = (bookingId, index) => {
  // Use booking ID if available for consistent color assignment, otherwise use index
  const colorIndex = bookingId ? (bookingId % RESERVATION_COLORS.length) : (index % RESERVATION_COLORS.length);
  return RESERVATION_COLORS[colorIndex];
};

export default function PropertyCalendar({ property, onClose }) {
  const [bookedDates, setBookedDates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [hoveredDate, setHoveredDate] = useState(null);

  useEffect(() => {
    fetchAvailability();
  }, [property.id]);

  const fetchAvailability = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`/api/properties/${property.id}/availability`);
      if (response.data.success) {
        // Assign unique colors to each booking based on booking ID
        const bookingsWithColors = (response.data.data || []).map((booking, index) => ({
          ...booking,
          color: getColorForBooking(booking.id, index),
        }));
        setBookedDates(bookingsWithColors);
      } else {
        setError('Failed to fetch availability');
      }
    } catch (err) {
      console.error('Error fetching availability:', err);
      setError('Failed to load calendar. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getDatesInRange = (startDate, endDate) => {
    const dates = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    const current = new Date(start);
    while (current <= end) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    return dates;
  };

  // Get booking information for a specific date
  const getBookingForDate = (date) => {
    const dateString = date.toISOString().split('T')[0];
    return bookedDates.find((booking) => {
      const checkIn = new Date(booking.check_in).toISOString().split('T')[0];
      const checkOut = new Date(booking.check_out).toISOString().split('T')[0];
      return dateString >= checkIn && dateString <= checkOut;
    });
  };

  // Check if a date is check-in date
  const isCheckInDate = (date, booking) => {
    if (!booking) return false;
    const dateString = date.toISOString().split('T')[0];
    const checkIn = new Date(booking.check_in).toISOString().split('T')[0];
    return dateString === checkIn;
  };

  // Check if a date is check-out date
  const isCheckOutDate = (date, booking) => {
    if (!booking) return false;
    const dateString = date.toISOString().split('T')[0];
    const checkOut = new Date(booking.check_out).toISOString().split('T')[0];
    return dateString === checkOut;
  };

  const getCalendarDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDay = firstDay.getDay();
    const days = [];
    const prevMonth = new Date(year, month, 0);
    for (let i = startDay - 1; i >= 0; i--) {
      days.push({ date: new Date(year, month - 1, prevMonth.getDate() - i), isCurrentMonth: false });
    }
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }
    const remainingDays = 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
      days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }
    return days;
  };

  const isDateToday = (date) => {
    const today = new Date();
    return date.getDate() === today.getDate() && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
  };

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Format date for display
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-gray-200 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{property.title}</h2>
            <p className="text-sm text-gray-600 mt-1">Property Availability Calendar</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="flex justify-center items-center py-12"><LoadingSpinner /></div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-800">{error}</p>
              <button onClick={fetchAvailability} className="mt-2 text-red-600 hover:text-red-800 underline text-sm">Try again</button>
            </div>
          ) : (
            <>
              <div className="flex justify-between items-center mb-6">
                <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                </button>
                <h3 className="text-xl font-semibold text-gray-900">{monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}</h3>
                <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1 mb-4">
                {dayNames.map((day) => (
                  <div key={day} className="text-center text-sm font-semibold text-gray-600 py-2">{day}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1 relative">
                {getCalendarDays().map((day, index) => {
                  const booking = getBookingForDate(day.date);
                  const isBooked = !!booking;
                  const isToday = isDateToday(day.date);
                  const isCheckIn = isCheckInDate(day.date, booking);
                  const isCheckOut = isCheckOutDate(day.date, booking);
                  const isHovered = hoveredDate === day.date.toISOString().split('T')[0];

                  // Build className for the date cell
                  let cellClasses = 'aspect-square flex items-center justify-center text-sm rounded-lg relative';
                  
                  if (!day.isCurrentMonth) {
                    cellClasses += ' text-gray-300 bg-white';
                  } else if (isBooked && booking) {
                    cellClasses += ` ${booking.color.bg} ${booking.color.text} font-semibold`;
                    // Add borders for check-in/check-out with stronger accent
                    if (isCheckIn) {
                      cellClasses += ` border-l-4 ${booking.color.border} shadow-sm`;
                    }
                    if (isCheckOut) {
                      cellClasses += ` border-r-4 ${booking.color.border} shadow-sm`;
                    }
                  } else {
                    cellClasses += ' bg-white text-gray-700 hover:bg-gray-50 border border-transparent hover:border-gray-200';
                  }

                  if (isToday) {
                    cellClasses += ' ring-2 ring-blue-500';
                  }

                  if (day.isCurrentMonth) {
                    cellClasses += ' cursor-pointer';
                  }

                  // Tooltip content
                  const tooltipContent = isBooked && booking ? (
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-4 py-2.5 bg-slate-800 text-white text-xs rounded-lg shadow-xl z-10 whitespace-nowrap pointer-events-none border border-slate-700">
                      <div className="font-semibold mb-1.5 text-white">Reservation #{booking.id}</div>
                      <div className="text-slate-200">Check-in: {formatDate(booking.check_in)}</div>
                      <div className="text-slate-200">Check-out: {formatDate(booking.check_out)}</div>
                      <div className="text-slate-200">Guests: {booking.guests}</div>
                      <div className="text-slate-200">Status: <span className="capitalize">{booking.status}</span></div>
                      <div className="text-white font-medium mt-1">Total: ${parseFloat(booking.total_price || 0).toFixed(2)}</div>
                      <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-1">
                        <div className="border-4 border-transparent border-t-slate-800"></div>
                      </div>
                    </div>
                  ) : null;

                  return (
                    <div
                      key={index}
                      className={cellClasses}
                      onMouseEnter={() => day.isCurrentMonth && setHoveredDate(day.date.toISOString().split('T')[0])}
                      onMouseLeave={() => setHoveredDate(null)}
                    >
                      {day.date.getDate()}
                      {isHovered && tooltipContent}
                    </div>
                  );
                })}
              </div>
              {/* Legend */}
              <div className="mt-6 space-y-4">
                <div className="flex items-center justify-center gap-6 text-sm flex-wrap">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-white rounded border border-gray-200"></div>
                    <span className="text-gray-600">Available</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded border-2 border-blue-500"></div>
                    <span className="text-gray-600">Today</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-blue-50 rounded border-l-4 border-blue-500"></div>
                    <span className="text-gray-600">Check-in</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-blue-50 rounded border-r-4 border-blue-500"></div>
                    <span className="text-gray-600">Check-out</span>
                  </div>
                </div>

                {/* Color-coded Reservations Legend */}
                {bookedDates.length > 0 && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-semibold text-gray-900 mb-3">Reservations:</h4>
                    <div className="space-y-2">
                      {bookedDates.map((booking, index) => (
                        <div
                          key={booking.id || index}
                          className={`flex items-center justify-between p-3 rounded-lg ${booking.color.bg} ${booking.color.border} border-2 transition-all hover:shadow-md`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full ${booking.color.accent} ${booking.color.border} border-2`}></div>
                            <div>
                              <div className="font-semibold text-sm">
                                Reservation #{booking.id || index + 1}
                              </div>
                              <div className="text-xs text-gray-600">
                                {formatDate(booking.check_in)} → {formatDate(booking.check_out)}
                              </div>
                            </div>
                          </div>
                          <div className="text-right text-xs">
                            <div className="font-medium">{booking.guests} {booking.guests === 1 ? 'guest' : 'guests'}</div>
                            <div className="text-gray-600 capitalize">{booking.status}</div>
                            <div className="font-semibold">${parseFloat(booking.total_price || 0).toFixed(2)}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

