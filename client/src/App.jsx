import './App.css'
import {Route, Routes, Navigate} from "react-router-dom";
import axios from "axios";
import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "./store/hooks";
import { fetchUserProfile } from "./store/slices/authSlice";
import ErrorBoundary from "./components/ErrorBoundary";
import BannedUserMessage from "./components/BannedUserMessage";
import LandingPage from "./pages/LandingPage.jsx";
import IndexPage from "./pages/IndexPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/registerPage.jsx";
import PropertyDetailPage from "./pages/PropertyDetailPage.jsx";
import CreatePropertyPage from "./pages/CreatePropertyPage.jsx";
import EditPropertyPage from "./pages/EditPropertyPage.jsx";
import AccountPage from "./pages/AccountPage.jsx";
import AccountViewPage from "./pages/AccountViewPage.jsx";
import BookingsPage from "./pages/BookingsPage.jsx";
import MyListingsPage from "./pages/MyListingsPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import HostBookingsPage from "./pages/HostBookingsPage.jsx";
import VerifyIdentityPage from "./pages/VerifyIdentityPage.jsx";
import ChatPage from "./pages/ChatPage.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import AdminUsersPage from "./pages/admin/AdminUsersPage.jsx";
import AdminPropertiesPage from "./pages/admin/AdminPropertiesPage.jsx";
import AdminBookingsPage from "./pages/admin/AdminBookingsPage.jsx";
import AdminReviewsPage from "./pages/admin/AdminReviewsPage.jsx";
import AdminChatPage from "./pages/admin/AdminChatPage.jsx";
import Layout from "./Layout.jsx";
import { getErrorMessage, logError, isAuthError } from "./utils/errorHandler";

console.log('VITE_API_BASE_URL:', import.meta.env.VITE_API_BASE_URL);
axios.defaults.baseURL = import.meta.env.VITE_API_BASE_URL;
axios.defaults.withCredentials = true;

// Axios response interceptor for global error handling
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    // Log error
    logError(error, 'Axios Interceptor');

    // Handle authentication errors globally
    if (isAuthError(error) && window.location.pathname !== '/login') {
      // Clear any stored auth data
      // Optionally redirect to login
      // window.location.href = '/login';
    }

    // Return error to be handled by component
    return Promise.reject(error);
  }
);

function App() {
  const dispatch = useAppDispatch();
  const { isReady } = useAppSelector((state) => state.auth);

  // Fetch user profile on app load
  useEffect(() => {
    if (!isReady) {
      dispatch(fetchUserProfile());
    }
  }, [dispatch, isReady]);

  return (
    <ErrorBoundary>
      <BannedUserMessage />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/properties" element={<Layout />}>
          <Route index element={<IndexPage />} />
        </Route>
        <Route path="/login" element={<Layout />}>
          <Route index element={<LoginPage />} />
        </Route>
        <Route path="/register" element={<Layout />}>
          <Route index element={<RegisterPage />} />
        </Route>
        <Route path="/properties/:id" element={<Layout />}>
          <Route index element={<PropertyDetailPage />} />
        </Route>
        <Route path="/create-property" element={<Layout />}>
          <Route index element={<CreatePropertyPage />} />
        </Route>
        <Route path="/edit-property/:id" element={<Layout />}>
          <Route index element={<EditPropertyPage />} />
        </Route>
        <Route path="/my-listings" element={<Layout />}>
          <Route index element={<MyListingsPage />} />
        </Route>
        <Route path="/account" element={<Layout />}>
          <Route index element={<AccountViewPage />} />
          <Route path="edit" element={<AccountPage />} />
        </Route>
        <Route path="/bookings" element={<Layout />}>
          <Route index element={<BookingsPage />} />
        </Route>
      <Route path="/dashboard" element={<Layout />}>
        <Route index element={<DashboardPage />} />
      </Route>
      <Route path="/host/bookings" element={<Layout />}>
        <Route index element={<HostBookingsPage />} />
      </Route>
      <Route path="/verify-identity" element={<Layout />}>
        <Route index element={<VerifyIdentityPage />} />
      </Route>
      <Route path="/chat" element={<Layout />}>
        <Route index element={<ChatPage />} />
      </Route>
      {/* Admin Routes */}
      <Route path="/admin" element={<AdminDashboard />}>
        <Route index element={<Navigate to="/admin/users" replace />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="properties" element={<AdminPropertiesPage />} />
        <Route path="bookings" element={<AdminBookingsPage />} />
        <Route path="reviews" element={<AdminReviewsPage />} />
        <Route path="chat" element={<AdminChatPage />} />
      </Route>
    </Routes>
    </ErrorBoundary>
  )
}

export default App