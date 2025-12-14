// Component to help debug role issues
// This will show current user role and allow manual refresh

import { useAppSelector, useAppDispatch } from '../store/hooks';
import { fetchUserProfile } from '../store/slices/authSlice';
import { refreshToken } from '../store/slices/authSlice';

export default function RoleDebugger() {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  if (!isAuthenticated || !user) {
    return null;
  }

  const handleRefreshProfile = () => {
    try {
      console.log('🔄 Manually refreshing user profile...');
      dispatch(fetchUserProfile());
    } catch (error) {
      console.error('Error refreshing profile:', error);
    }
  };

  const handleRefreshToken = () => {
    try {
      console.log('🔄 Manually refreshing JWT token...');
      if (refreshToken) {
        dispatch(refreshToken());
      } else {
        console.error('refreshToken is not available');
      }
    } catch (error) {
      console.error('Error refreshing token:', error);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 bg-white border-2 border-purple-500 rounded-lg p-4 shadow-xl z-50 max-w-sm">
      <div className="text-sm font-semibold text-gray-900 mb-2">🔍 Role Debugger</div>
      <div className="text-xs space-y-1 mb-3">
        <div>Email: <span className="font-mono">{user.email}</span></div>
        <div>Role: <span className={`font-bold ${user.role === 'admin' ? 'text-purple-600' : 'text-gray-600'}`}>{user.role || 'NOT SET'}</span></div>
        <div>Is Host: <span>{user.is_host ? 'Yes' : 'No'}</span></div>
        <div>Is Admin: <span className={user.role === 'admin' ? 'text-green-600 font-bold' : 'text-red-600'}>{user.role === 'admin' ? '✅ Yes' : '❌ No'}</span></div>
      </div>
      <div className="flex gap-2">
        <button
          onClick={handleRefreshProfile}
          className="flex-1 bg-purple-500 text-white text-xs py-1.5 px-2 rounded hover:bg-purple-600 transition-colors"
        >
          Refresh Profile
        </button>
        <button
          onClick={handleRefreshToken}
          className="flex-1 bg-pink-500 text-white text-xs py-1.5 px-2 rounded hover:bg-pink-600 transition-colors"
        >
          Refresh Token
        </button>
      </div>
      <div className="text-xs text-gray-500 mt-2">
        Check browser console for details
      </div>
    </div>
  );
}
