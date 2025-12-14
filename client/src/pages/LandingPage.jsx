import React, { useState, useEffect, useContext, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { logoutUser, fetchUserProfile } from '../store/slices/authSlice';
import NotificationBell from '../components/NotificationBell';
import { getImageUrl } from '../config/api';

const LandingPage = () => {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  // Helper function to check if user is admin (with fallbacks)
  const isAdminUser = () => {
    if (!user) {
      console.log('❌ isAdminUser: No user object');
      return false;
    }

    // Check role with multiple fallbacks - be very explicit
    const rawRole = user.role;
    const role = typeof rawRole === 'string' ? rawRole.toLowerCase().trim() : '';
    const isAdmin = role === 'admin';

    // Always log for admin users to help debug
    if (user.email?.toLowerCase().includes('admin') || user.name?.toLowerCase() === 'admin' || rawRole === 'admin') {
      console.log('🔍 isAdminUser check:', {
        rawRole,
        role,
        isAdmin,
        userRole: user.role,
        userEmail: user.email,
        userName: user.name,
        fullUser: user
      });
    }

    // If role is explicitly 'admin', return true
    if (role === 'admin') {
      console.log('✅ isAdminUser: TRUE - User is admin');
      return true;
    }

    // If role is missing but user appears to be admin, log warning
    if (!rawRole && (user.email?.toLowerCase().includes('admin') || user.name?.toLowerCase() === 'admin')) {
      console.warn('⚠️ isAdminUser: Role is missing but user appears to be admin. Role:', rawRole);
    }

    return false;
  };

  // Debug: Log user role when component mounts or user changes
  useEffect(() => {
    if (user) {
      console.log('LandingPage - Current user:', {
        id: user.id,
        email: user.email,
        role: user.role,
        is_host: user.is_host,
        isAdmin: isAdminUser(),
        fullUserObject: user
      });
      console.log('Role check:', {
        'user.role === "admin"': user.role === 'admin',
        'user.role value': user.role,
        'typeof user.role': typeof user.role,
        'isAdminUser()': isAdminUser()
      });
    }
  }, [user]);

  // Force refresh profile if user exists but role is missing or incorrect
  useEffect(() => {
    if (isAuthenticated && user) {
      // Always refresh profile once on mount to ensure we have the latest role from database
      const hasRefreshed = sessionStorage.getItem('profileRefreshed');
      if (!hasRefreshed) {
        console.log('🔄 First load: Refreshing profile to get latest role from database...');
        dispatch(fetchUserProfile()).then((result) => {
          sessionStorage.setItem('profileRefreshed', 'true');
          if (result.payload) {
            console.log('✅ Profile refreshed, new role:', result.payload.role);
          }
        });
      }
      // If role is completely missing, fetch profile
      else if (!user.role) {
        console.log('⚠️ User role missing, fetching fresh profile...');
        dispatch(fetchUserProfile());
      }
      // If user email/name suggests admin but role is not admin, refresh profile
      else if ((user.email?.toLowerCase().includes('admin') || user.name?.toLowerCase() === 'admin') && user.role !== 'admin') {
        console.log('⚠️ User appears to be admin but role not set correctly, refreshing profile...');
        dispatch(fetchUserProfile());
      }
    }
  }, [isAuthenticated, user, dispatch]);
  const [properties, setProperties] = useState([]);
  const [searchForm, setSearchForm] = useState({
    location: '',
    checkin: '',
    checkout: ''
  });
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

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

  // Load featured properties
  useEffect(() => {
    loadFeaturedProperties();

    // Add smooth scrolling for anchor links
    const handleAnchorClick = (e) => {
      const target = e.target.closest('a[href^="#"]');
      if (target) {
        e.preventDefault();
        const targetId = target.getAttribute('href');
        if (targetId === '#') return;

        const targetElement = document.querySelector(targetId);
        if (targetElement) {
          window.scrollTo({
            top: targetElement.offsetTop - 80,
            behavior: 'smooth'
          });
        }
      }
    };

    document.addEventListener('click', handleAnchorClick);

    return () => {
      document.removeEventListener('click', handleAnchorClick);
    };
  }, []);

  const loadFeaturedProperties = async () => {
    try {
      const response = await fetch('http://localhost:4000/api/properties?limit=6');
      const data = await response.json();
      if (data.success) {
        setProperties(data.data);
      }
    } catch (error) {
      console.error('Error loading properties:', error);
      // Fallback to sample data if API fails
      setProperties([
        {
          id: 1,
          title: "Modern Beachfront Villa",
          location: "Bali, Indonesia",
          price_per_night: 189,
          rating: 4.92,
          reviews: 124,
          images: ["https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=640&h=360&fit=crop"]
        },
        {
          id: 2,
          title: "Cozy Mountain Cabin",
          location: "Aspen, Colorado",
          price_per_night: 145,
          rating: 4.87,
          reviews: 89,
          images: ["https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=640&h=360&fit=crop"]
        },
        {
          id: 3,
          title: "Historic City Apartment",
          location: "Paris, France",
          price_per_night: 120,
          rating: 4.95,
          reviews: 203,
          images: ["https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=640&h=360&fit=crop"]
        },
        {
          id: 4,
          title: "Luxury Desert Retreat",
          location: "Scottsdale, Arizona",
          price_per_night: 299,
          rating: 4.89,
          reviews: 156,
          images: ["https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=640&h=360&fit=crop"]
        },
        {
          id: 5,
          title: "Seaside Cottage",
          location: "Cornwall, UK",
          price_per_night: 110,
          rating: 4.91,
          reviews: 98,
          images: ["https://images.unsplash.com/photo-1520637836862-4d197d17c93a?w=640&h=360&fit=crop"]
        },
        {
          id: 6,
          title: "Urban Loft Downtown",
          location: "New York, USA",
          price_per_night: 220,
          rating: 4.85,
          reviews: 176,
          images: ["https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=640&h=360&fit=crop"]
        }
      ]);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    // Navigate to properties page with search parameters
    const searchParams = new URLSearchParams();
    if (searchForm.location) searchParams.set('city', searchForm.location);
    if (searchForm.checkin) searchParams.set('checkin', searchForm.checkin);
    if (searchForm.checkout) searchParams.set('checkout', searchForm.checkout);

    navigate(`/properties?${searchParams.toString()}`);
  };

  const handleInputChange = (e) => {
    setSearchForm({
      ...searchForm,
      [e.target.name]: e.target.value
    });
  };


  const handleLogout = async () => {
    try {
      await dispatch(logoutUser()).unwrap();
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <div className="font-[Poppins] bg-white">
      {/* Navigation */}
      <nav className="relative z-50 px-6 md:px-12 py-5 flex justify-between items-center bg-white/95 backdrop-blur-lg shadow-sm sticky top-0 border-b border-gray-100">
        <Link to="/" className="text-gray-900 font-bold text-2xl flex items-center gap-2 group">
          <div className="p-2 bg-gradient-to-br from-purple-500 via-pink-500 to-rose-500 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
          </div>
          <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">ShareBnB</span>
        </Link>
        <ul className="hidden md:flex gap-8">
          <li><a href="#explore" className="text-gray-700 font-medium hover:text-purple-600 transition-colors duration-200">Explore</a></li>
          {user && user.role === 'admin' && (
            <li><Link to="/admin" className="text-gray-700 font-medium hover:text-purple-600 transition-colors duration-200">Admin</Link></li>
          )}
          {user && user.is_host && (
            <li><Link to="/dashboard" className="text-gray-700 font-medium hover:text-purple-600 transition-colors duration-200">Dashboard</Link></li>
          )}
          {user && user.is_host && (
            <li><Link to="/create-property" className="text-gray-700 font-medium hover:text-purple-600 transition-colors duration-200">Host</Link></li>
          )}
          <li><a href="#help" className="text-gray-700 font-medium hover:text-purple-600 transition-colors duration-200">Help</a></li>
        </ul>
        <div className="flex gap-4 items-center">
          {user ? (
            <>
              {/* Messages Icon */}
              {!user.is_banned && (
                <div
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    navigate('/chat');
                  }}
                  className="cursor-pointer text-gray-700 hover:text-purple-600 transition-colors"
                  title="Messages"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
              )}
              <NotificationBell />
              {isAdminUser() ? (
                <>
                  {/* Admin Dropdown Menu */}
                  <div className="relative" ref={dropdownRef}>
                    <button
                      onClick={() => setDropdownOpen(!dropdownOpen)}
                      className="bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full px-5 py-2.5 hover:from-purple-600 hover:to-pink-600 transition-all flex items-center gap-2 shadow-lg hover:shadow-xl transform hover:scale-105 font-medium"
                    >
                      Admin Menu
                      <svg
                        className={`w-4 h-4 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {dropdownOpen && (
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-2xl py-2 z-50 border border-gray-100 overflow-hidden">
                        <Link
                          to="/admin"
                          onClick={() => setDropdownOpen(false)}
                          className="block px-4 py-2.5 text-gray-700 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 hover:text-purple-600 transition-all font-semibold"
                        >
                          🛡️ Admin Dashboard
                        </Link>
                        {user.is_host && (
                          <>
                            <div className="border-t border-gray-100 my-1"></div>
                            <Link
                              to="/create-property"
                              onClick={() => setDropdownOpen(false)}
                              className="block px-4 py-2.5 text-gray-700 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 hover:text-purple-600 transition-all"
                            >
                              Add Property
                            </Link>
                            <Link
                              to="/my-listings"
                              onClick={() => setDropdownOpen(false)}
                              className="block px-4 py-2.5 text-gray-700 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 hover:text-purple-600 transition-all"
                            >
                              My Listings
                            </Link>
                            <Link
                              to="/host/bookings"
                              onClick={() => setDropdownOpen(false)}
                              className="block px-4 py-2.5 text-gray-700 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 hover:text-purple-600 transition-all"
                            >
                              Booking Requests
                            </Link>
                          </>
                        )}
                        <div className="border-t border-gray-100 my-1"></div>
                        <Link
                          to="/bookings"
                          onClick={() => setDropdownOpen(false)}
                          className="block px-4 py-2.5 text-gray-700 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 hover:text-purple-600 transition-all"
                        >
                          My Bookings
                        </Link>
                      </div>
                    )}
                  </div>
                </>
              ) : user.is_host ? (
                <>
                  {/* Host Dropdown Menu */}
                  <div className="relative" ref={dropdownRef}>
                    <button
                      onClick={() => setDropdownOpen(!dropdownOpen)}
                      className="bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full px-5 py-2.5 hover:from-purple-600 hover:to-pink-600 transition-all flex items-center gap-2 shadow-lg hover:shadow-xl transform hover:scale-105 font-medium"
                    >
                      Host Menu
                      <svg
                        className={`w-4 h-4 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {dropdownOpen && (
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-2xl py-2 z-50 border border-gray-100 overflow-hidden">
                        <Link
                          to="/create-property"
                          onClick={() => setDropdownOpen(false)}
                          className="block px-4 py-2.5 text-gray-700 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 hover:text-purple-600 transition-all"
                        >
                          Add Property
                        </Link>
                        <Link
                          to="/my-listings"
                          onClick={() => setDropdownOpen(false)}
                          className="block px-4 py-2.5 text-gray-700 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 hover:text-purple-600 transition-all"
                        >
                          My Listings
                        </Link>
                        <Link
                          to="/bookings"
                          onClick={() => setDropdownOpen(false)}
                          className="block px-4 py-2.5 text-gray-700 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 hover:text-purple-600 transition-all"
                        >
                          My Bookings
                        </Link>
                        <Link
                          to="/host/bookings"
                          onClick={() => setDropdownOpen(false)}
                          className="block px-4 py-2.5 text-gray-700 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 hover:text-purple-600 transition-all"
                        >
                          Booking Requests
                        </Link>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* Non-host users: Show My Bookings button */
                <Link to="/bookings" className="text-gray-700 border-2 border-gray-300 rounded-full px-5 py-2.5 hover:border-purple-500 hover:text-purple-600 transition-all font-medium">
                  My Bookings
                </Link>
              )}
              <div className="flex items-center gap-3">
                {user.avatar ? (
                  <img
                    src={getImageUrl(user.avatar)}
                    alt={user.name}
                    className="w-10 h-10 rounded-full object-cover border-2 border-purple-200 shadow-md"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center shadow-md">
                    <span className="text-white text-sm font-semibold">
                      {user.name?.charAt(0)?.toUpperCase() || 'U'}
                    </span>
                  </div>
                )}
                <span className="text-gray-700 text-sm font-medium hidden lg:block">
                  {user.name}
                </span>
              </div>
              <Link to="/account" className="text-gray-700 border-2 border-gray-300 rounded-full px-5 py-2.5 hover:border-purple-500 hover:text-purple-600 transition-all font-medium">
                Account
              </Link>
              <button
                onClick={handleLogout}
                className="bg-gradient-to-r from-red-500 to-rose-500 text-white rounded-full px-5 py-2.5 hover:from-red-600 hover:to-rose-600 transition-all shadow-lg hover:shadow-xl transform hover:scale-105 font-medium"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-gray-700 border-2 border-gray-300 rounded-full px-5 py-2.5 hover:border-purple-500 hover:text-purple-600 transition-all font-medium">
                Log in
              </Link>
              <Link to="/register" className="bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full px-5 py-2.5 hover:from-purple-600 hover:to-pink-600 transition-all shadow-lg hover:shadow-xl transform hover:scale-105 font-medium">
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section id="hero" className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-2000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-rose-300 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-4000"></div>
        </div>

        <div className="container mx-auto px-4 text-center relative z-10 py-20">
          <div className="mb-8 animate-fade-in">
            <div className="inline-block px-4 py-2 bg-white/80 backdrop-blur-sm rounded-full shadow-lg mb-6">
              <span className="text-sm font-semibold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                ✨ Discover Unique Stays Worldwide
              </span>
            </div>
          </div>

          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold mb-6 leading-tight animate-fade-in-up">
            <span className="bg-gradient-to-r from-gray-900 via-purple-900 to-pink-900 bg-clip-text text-transparent">
              Find Your Perfect
            </span>
            <br />
            <span className="bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 bg-clip-text text-transparent">
              Stay
            </span>
          </h1>

          <p className="text-xl md:text-2xl text-gray-700 mb-12 max-w-3xl mx-auto font-medium animate-fade-in-up animation-delay-200">
            Discover unique accommodations around the world. Book unforgettable experiences with local hosts and create memories that last forever.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-4 mb-16 animate-fade-in-up animation-delay-400">
            <a
              href="#explore"
              className="group bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-4 px-10 rounded-full shadow-xl transform transition-all duration-300 hover:scale-110 hover:shadow-2xl flex items-center justify-center gap-2"
            >
              <span>Explore Stays</span>
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </a>
            {user ? (
              <>
                {user.is_host && (
                  <Link
                    to="/dashboard"
                    className="bg-white hover:bg-gray-50 text-purple-600 font-semibold py-4 px-10 rounded-full shadow-xl border-2 border-purple-200 transform transition-all duration-300 hover:scale-110 hover:shadow-2xl"
                  >
                    Dashboard
                  </Link>
                )}
                <Link
                  to="/properties"
                  className="bg-white hover:bg-gray-50 text-purple-600 font-semibold py-4 px-10 rounded-full shadow-xl border-2 border-purple-200 transform transition-all duration-300 hover:scale-110 hover:shadow-2xl"
                >
                  Browse Properties
                </Link>
              </>
            ) : (
              <Link
                to="/register"
                className="bg-white hover:bg-gray-50 text-purple-600 font-semibold py-4 px-10 rounded-full shadow-xl border-2 border-purple-200 transform transition-all duration-300 hover:scale-110 hover:shadow-2xl"
              >
                Sign Up
              </Link>
            )}
          </div>

          {/* Trust Indicators */}
          <div className="flex flex-wrap justify-center gap-8 text-sm text-gray-600 animate-fade-in animation-delay-600">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span className="font-medium">Verified Hosts</span>
            </div>
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span className="font-medium">24/7 Support</span>
            </div>
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span className="font-medium">Secure Booking</span>
            </div>
          </div>
        </div>
      </section>

      {/* Search Section */}
      <section className="py-20 bg-gradient-to-b from-purple-50 via-pink-50 to-white">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto bg-white rounded-3xl shadow-2xl p-8 md:p-10 -mt-32 relative z-10 border border-purple-100">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2 text-center bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Search for your next adventure
            </h2>
            <p className="text-gray-600 text-center mb-8">Find the perfect stay for your dream vacation</p>
            <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block text-gray-700 text-sm font-semibold mb-2">
                  Where
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="location"
                    value={searchForm.location}
                    onChange={handleInputChange}
                    placeholder="Search destinations"
                    className="w-full p-4 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-gray-50 focus:bg-white"
                  />
                  <svg className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
              </div>
              <div>
                <label className="block text-gray-700 text-sm font-semibold mb-2">
                  Check in
                </label>
                <input
                  type="date"
                  name="checkin"
                  value={searchForm.checkin}
                  onChange={handleInputChange}
                  className="w-full p-4 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-gray-50 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-gray-700 text-sm font-semibold mb-2">
                  Check out
                </label>
                <input
                  type="date"
                  name="checkout"
                  value={searchForm.checkout}
                  onChange={handleInputChange}
                  className="w-full p-4 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-gray-50 focus:bg-white"
                />
              </div>
            </form>
            <div className="mt-8 flex justify-center">
              <button
                type="submit"
                onClick={handleSearch}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-4 px-12 rounded-xl shadow-xl transition-all duration-300 transform hover:scale-105 hover:shadow-2xl"
              >
                Search
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Properties */}
      <section id="explore" className="py-24 bg-gradient-to-b from-white via-purple-50/30 to-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <div className="inline-block px-4 py-2 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full mb-4">
              <span className="text-sm font-semibold text-purple-600">✨ Featured Collection</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Featured Properties
              </span>
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto text-lg">Discover our handpicked selection of unique stays around the world</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {properties.map((property, index) => (
              <Link
                key={property.id}
                to={`/properties/${property.id}`}
                className="group property-card bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-500 cursor-pointer block border border-gray-100 hover:border-purple-200 transform hover:-translate-y-3"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="relative overflow-hidden">
                  <img
                    src={property.images?.[0] || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=640&h=360&fit=crop'}
                    alt={property.title}
                    className="w-full h-64 object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div
                    className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm rounded-full p-2.5 shadow-lg z-10 hover:bg-white transition-all transform hover:scale-110"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                  >
                    <svg className="w-5 h-5 text-gray-500 hover:text-red-500 cursor-pointer transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                  </div>
                </div>
                <div className="p-6">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-900 mb-1 group-hover:text-purple-600 transition-colors">{property.title}</h3>
                      <p className="text-gray-600 flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {property.location}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 bg-gradient-to-r from-yellow-100 to-orange-100 px-3 py-1.5 rounded-full">
                      <svg className="text-yellow-500 w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      <span className="text-gray-800 font-bold text-sm">{property.rating}</span>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-between items-center pt-4 border-t border-gray-100">
                    <div>
                      <p className="text-gray-900">
                        <span className="text-2xl font-bold text-purple-600">${property.price_per_night}</span>
                        <span className="text-gray-600 ml-1">/ night</span>
                      </p>
                      <p className="text-gray-500 text-sm mt-1">{property.reviews} reviews</p>
                    </div>
                    <span className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-5 py-2.5 rounded-xl transition-all duration-300 inline-block font-semibold shadow-lg hover:shadow-xl transform hover:scale-105">
                      Book Now
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="text-center mt-16">
            <Link
              to="/properties"
              className="inline-block bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-4 px-10 rounded-xl shadow-xl transition-all duration-300 transform hover:scale-105 hover:shadow-2xl"
            >
              View All Properties
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 bg-gradient-to-b from-white to-purple-50/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <div className="inline-block px-4 py-2 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full mb-4">
              <span className="text-sm font-semibold text-purple-600">How It Works</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                How ShareBnB Works
              </span>
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto text-lg">Finding and booking unique accommodations has never been easier</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <div className="text-center group">
              <div className="w-24 h-24 bg-gradient-to-br from-purple-100 to-pink-100 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg group-hover:shadow-xl transform group-hover:scale-110 transition-all duration-300">
                <svg className="text-purple-600 w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Find Your Place</h3>
              <p className="text-gray-600 leading-relaxed">Search our extensive collection of unique properties around the world.</p>
            </div>

            <div className="text-center group">
              <div className="w-24 h-24 bg-gradient-to-br from-purple-100 to-pink-100 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg group-hover:shadow-xl transform group-hover:scale-110 transition-all duration-300">
                <svg className="text-purple-600 w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Book It</h3>
              <p className="text-gray-600 leading-relaxed">Reserve your stay with our secure booking system and instant confirmation.</p>
            </div>

            <div className="text-center group">
              <div className="w-24 h-24 bg-gradient-to-br from-purple-100 to-pink-100 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg group-hover:shadow-xl transform group-hover:scale-110 transition-all duration-300">
                <svg className="text-purple-600 w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Enjoy Your Stay</h3>
              <p className="text-gray-600 leading-relaxed">Experience authentic hospitality and create unforgettable memories.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 bg-gradient-to-b from-white to-purple-50/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <div className="inline-block px-4 py-2 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full mb-4">
              <span className="text-sm font-semibold text-purple-600">💬 Testimonials</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                What Our Guests Say
              </span>
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto text-lg">Real stories from travelers who found their perfect stay</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="testimonial-card bg-white p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 border border-purple-100 transform hover:-translate-y-2">
              <div className="flex items-center mb-6">
                <div className="w-14 h-14 rounded-full overflow-hidden mr-4 ring-2 ring-purple-200">
                  <img src="https://images.unsplash.com/photo-1494790108755-2616b612b786?w=320&h=240&fit=crop&crop=face" alt="Guest" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">Sarah Johnson</h4>
                  <p className="text-gray-600 text-sm">New York, USA</p>
                </div>
              </div>
              <p className="text-gray-700 mb-4 leading-relaxed">"The villa in Bali was absolutely stunning! The host went above and beyond to make our stay memorable."</p>
              <div className="flex text-yellow-400">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
            </div>

            <div className="testimonial-card bg-white p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 border border-purple-100 transform hover:-translate-y-2">
              <div className="flex items-center mb-6">
                <div className="w-14 h-14 rounded-full overflow-hidden mr-4 ring-2 ring-purple-200">
                  <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=320&h=240&fit=crop&crop=face" alt="Guest" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">Michael Chen</h4>
                  <p className="text-gray-600 text-sm">Toronto, Canada</p>
                </div>
              </div>
              <p className="text-gray-700 mb-4 leading-relaxed">"Booking through ShareBnB was seamless. We found a cozy apartment in Paris that exceeded our expectations."</p>
              <div className="flex text-yellow-400">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
            </div>

            <div className="testimonial-card bg-white p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 border border-purple-100 transform hover:-translate-y-2">
              <div className="flex items-center mb-6">
                <div className="w-14 h-14 rounded-full overflow-hidden mr-4 ring-2 ring-purple-200">
                  <img src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=320&h=240&fit=crop&crop=face" alt="Guest" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">Emma Rodriguez</h4>
                  <p className="text-gray-600 text-sm">Madrid, Spain</p>
                </div>
              </div>
              <p className="text-gray-700 mb-4 leading-relaxed">"As a host, ShareBnB helped me connect with amazing travelers from around the globe. Highly recommended!"</p>
              <div className="flex text-yellow-400">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-br from-purple-600 via-pink-600 to-rose-600 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full filter blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full filter blur-3xl"></div>
        </div>
        <div className="container mx-auto px-4 text-center relative z-10">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">Ready to Start Your Journey?</h2>
          <p className="text-xl md:text-2xl mb-12 max-w-2xl mx-auto opacity-95">Join thousands of hosts and guests creating unforgettable experiences</p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            {user && user.is_host ? (
              <Link
                to="/create-property"
                className="bg-white text-purple-600 hover:bg-gray-50 font-bold py-4 px-10 rounded-full shadow-2xl transform transition-all duration-300 hover:scale-110 hover:shadow-3xl"
              >
                List Your Property
              </Link>
            ) : (
              <Link
                to="/register"
                className="bg-white text-purple-600 hover:bg-gray-50 font-bold py-4 px-10 rounded-full shadow-2xl transform transition-all duration-300 hover:scale-110 hover:shadow-3xl"
              >
                Join ShareBnB
              </Link>
            )}
            <Link
              to="/properties"
              className="bg-transparent border-3 border-white hover:bg-white hover:text-purple-600 font-bold py-4 px-10 rounded-full shadow-2xl transform transition-all duration-300 hover:scale-110"
            >
              Explore Stays
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 text-white py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent mb-4">ShareBnB</h3>
              <p className="text-gray-300 mb-4">
                Find unique places to stay and things to do around the world.
              </p>
              <div className="flex gap-4">
                <a href="#" className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-gradient-to-r hover:from-purple-500 hover:to-pink-500 transition-all transform hover:scale-110 shadow-lg">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 4.557c-.883.392-1.83.658-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z" />
                  </svg>
                </a>
                <a href="#" className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-gradient-to-r hover:from-purple-500 hover:to-pink-500 transition-all transform hover:scale-110 shadow-lg">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M22.46 6c-.77.35-1.6.58-2.46.69.88-.53 1.56-1.37 1.88-2.38-.83.5-1.75.85-2.72 1.05C18.37 4.5 17.26 4 16 4c-2.35 0-4.27 1.92-4.27 4.29 0 .34.04.67.11.98C8.28 9.09 5.11 7.38 3 4.79c-.37.63-.58 1.37-.58 2.15 0 1.49.75 2.81 1.91 3.56-.71 0-1.37-.2-1.95-.5v.03c0 2.08 1.48 3.82 3.44 4.21a4.22 4.22 0 0 1-1.93.07 4.28 4.28 0 0 0 4 2.98 8.521 8.521 0 0 1-5.33 1.84c-.34 0-.68-.02-1.02-.06C3.44 20.29 5.7 21 8.12 21 16 21 20.33 14.46 20.33 8.79c0-.19 0-.37-.01-.56.84-.6 1.56-1.36 2.14-2.23z" />
                  </svg>
                </a>
                <a href="#" className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-gradient-to-r hover:from-purple-500 hover:to-pink-500 transition-all transform hover:scale-110 shadow-lg">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.174-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.402.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.357-.629-2.746-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24.009 12.017 24.009c6.624 0 11.99-5.367 11.99-11.988C24.007 5.367 18.641.001 12.017.001z" />
                  </svg>
                </a>
                <a href="#" className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-gradient-to-r hover:from-purple-500 hover:to-pink-500 transition-all transform hover:scale-110 shadow-lg">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                  </svg>
                </a>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">About</h3>
              <ul className="space-y-2">
                <li><a href="#" className="text-gray-300 hover:text-white">About Us</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white">Careers</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white">Press</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white">Policies</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white">Accessibility</a></li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Discover</h3>
              <ul className="space-y-2">
                <li><a href="#" className="text-gray-300 hover:text-white">Trust & Safety</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white">Travel Credit</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white">Gift Cards</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white">ShareBnB Citizen</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white">Business Travel</a></li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Hosting</h3>
              <ul className="space-y-2">
                <li><a href="#" className="text-gray-300 hover:text-white">Why Host</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white">Hospitality</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white">Responsible Hosting</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white">Community Center</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-white/10 mt-12 pt-8 text-center">
            <p className="text-gray-400">&copy; 2024 ShareBnB, Inc. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
