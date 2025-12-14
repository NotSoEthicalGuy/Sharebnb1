import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "./store/hooks";
import { logoutUser } from "./store/slices/authSlice";
import { fetchChatUnreadCount } from "./store/slices/chatSlice";
import NotificationBell from "./components/NotificationBell";
import { getImageUrl } from "./config/api";

export default function Header() {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const { unreadCount } = useAppSelector((state) => state.chat);
  const isAdminUser = useAppSelector((state) => state.auth.user?.role === 'admin');
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await dispatch(logoutUser()).unwrap();
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <header className="relative z-50 px-8 py-6 flex justify-between items-center bg-black bg-opacity-90 backdrop-blur-sm">
      {/* Logo */}
      <Link to={'/'} className="text-white font-bold text-2xl flex items-center">
        <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
        ShareBnB
      </Link>

      {/* Navigation Links */}
      <ul className="hidden md:flex gap-8">
        <li><Link to="/properties" className="text-white font-medium hover:opacity-80">Explore</Link></li>
        {isAuthenticated && user && user.is_host && (
          <li><Link to="/dashboard" className="text-white font-medium hover:opacity-80">Dashboard</Link></li>
        )}
        {user && user.is_host && (
          <li><Link to="/create-property" className="text-white font-medium hover:opacity-80">Host</Link></li>
        )}
        {isAdminUser && (
          <li><Link to="/admin" className="text-white font-medium hover:opacity-80">Admin</Link></li>
        )}
        <li><a href="#help" className="text-white font-medium hover:opacity-80">Help</a></li>
      </ul>

      {/* User Menu */}
      <div className="flex gap-4 items-center">
        {isAuthenticated && user ? (
          <>
            {/* Messages Icon */}
            {!user.is_banned && (
              <div
                onClick={() => navigate('/chat')}
                className="cursor-pointer text-white hover:opacity-80 transition-opacity relative"
                title="Messages"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </div>
            )}
            <NotificationBell />
            {user.is_host ? (
              <>
                {/* Host Dropdown Menu */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="bg-teal-500 text-white border border-teal-600 rounded-full px-4 py-2 hover:bg-teal-600 transition-all flex items-center gap-2"
                  >
                    Host Menu
                    <svg
                      className={`w-4 h-4 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-teal-500 rounded-lg shadow-lg py-2 z-50 border border-teal-600">
                      <Link
                        to="/create-property"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2 text-white hover:bg-teal-600 transition-colors"
                      >
                        Add Property
                      </Link>
                      <Link
                        to="/my-listings"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2 text-white hover:bg-teal-600 transition-colors"
                      >
                        My Listings
                      </Link>
                      <Link
                        to="/bookings"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2 text-white hover:bg-teal-600 transition-colors"
                      >
                        My Bookings
                      </Link>
                      <Link
                        to="/host/bookings"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2 text-white hover:bg-teal-600 transition-colors"
                      >
                        Booking Requests
                      </Link>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Non-host users: Show My Bookings button */
              <Link to="/bookings" className="text-white border border-white rounded-full px-4 py-2 hover:bg-white hover:text-teal-600 transition-all">
                My Bookings
              </Link>
            )}
            <div className="flex items-center gap-2">
              {user.avatar ? (
                <img
                  src={getImageUrl(user.avatar)}
                  alt={user.name}
                  className="w-8 h-8 rounded-full object-cover border-2 border-white"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gray-500 flex items-center justify-center">
                  <span className="text-white text-xs font-semibold">
                    {user.name?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                </div>
              )}
              <span className="text-white text-sm">
                Welcome, {user.name}
              </span>
            </div>
            <Link to="/account" className="text-white border border-white rounded-full px-4 py-2 hover:bg-white hover:text-teal-600 transition-all">
              Account
            </Link>
            <button
              onClick={handleLogout}
              className="bg-red-500 text-white rounded-full px-4 py-2 hover:bg-red-600 transition-all"
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="text-white border border-white rounded-full px-4 py-2 hover:bg-white hover:text-teal-600 transition-all">
              Log in
            </Link>
            <Link to="/register" className="bg-teal-500 text-white rounded-full px-4 py-2 hover:bg-teal-600 transition-all">
              Sign up
            </Link>
          </>
        )}
      </div>
    </header>
  );
}