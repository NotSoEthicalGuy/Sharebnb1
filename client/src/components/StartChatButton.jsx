import { useState } from 'react';
import { useAppSelector } from '../store/hooks';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function StartChatButton({ otherUserId, otherUserName, className = '' }) {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleStartChat = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (user?.is_banned) {
      alert('Your account has been suspended. Contact support for more information.');
      return;
    }

    if (user?.id === otherUserId) {
      alert('You cannot start a chat with yourself.');
      return;
    }

    try {
      setLoading(true);

      // Create or get conversation
      const response = await axios.post('/api/chat/conversations', {
        otherUserId: otherUserId
      });

      if (response.data.success) {
        // Navigate to chat page with the conversation selected
        navigate('/chat', {
          state: {
            selectedConversationId: response.data.data.id,
            otherUserName: otherUserName
          }
        });
      }
    } catch (error) {
      console.error('Error starting chat:', error);
      if (error.response?.data?.error) {
        alert(`Cannot start chat: ${error.response.data.error}`);
      } else {
        alert('Failed to start chat. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Don't show button if user is banned or if it's their own profile
  if (user?.is_banned || user?.id === otherUserId) {
    return null;
  }

  return (
    <button
      onClick={handleStartChat}
      disabled={loading}
      className={`inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      {loading ? (
        <>
          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          Starting...
        </>
      ) : (
        <>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          Message
        </>
      )}
    </button>
  );
}
