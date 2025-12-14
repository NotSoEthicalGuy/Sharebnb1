import { useState, useEffect, useRef } from 'react';
import { useAppSelector } from '../../store/hooks';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminChatPage() {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(null);
  const [deleteType, setDeleteType] = useState(null); // 'message' or 'conversation'

  const messagesEndRef = useRef(null);

  // Redirect if not admin
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (user?.role !== 'admin') {
      navigate('/');
      return;
    }

    fetchConversations();
  }, [isAuthenticated, user, navigate]);

  // Scroll to bottom when messages load
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/chat/admin/conversations');
      if (response.data.success) {
        setConversations(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
      alert('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  const fetchConversationMessages = async (conversationId) => {
    try {
      const response = await axios.get(`/api/chat/admin/conversations/${conversationId}/messages`);
      if (response.data.success) {
        setMessages(response.data.data.messages);
        setSelectedConversation(response.data.data.conversation);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      alert('Failed to load conversation messages');
    }
  };

  const selectConversation = async (conversation) => {
    await fetchConversationMessages(conversation.id);
  };

  const handleDeleteMessage = async (messageId) => {
    try {
      setActionLoading(true);
      await axios.delete(`/api/admin/messages/${messageId}`);

      // Remove the message from the current view
      setMessages(prev => prev.filter(msg => msg.id !== messageId));

      // Refresh conversations list to update message counts
      await fetchConversations();

      setShowDeleteModal(null);
    } catch (error) {
      console.error('Error deleting message:', error);
      alert('Failed to delete message: ' + (error.response?.data?.error || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteConversation = async (conversationId) => {
    try {
      setActionLoading(true);
      await axios.delete(`/api/admin/conversations/${conversationId}`);

      // Remove from conversations list
      setConversations(prev => prev.filter(conv => conv.id !== conversationId));

      // Clear selected conversation if it was deleted
      if (selectedConversation?.id === conversationId) {
        setSelectedConversation(null);
        setMessages([]);
      }

      setShowDeleteModal(null);
    } catch (error) {
      console.error('Error deleting conversation:', error);
      alert('Failed to delete conversation: ' + (error.response?.data?.error || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;

    if (diff < 60000) { // Less than 1 minute
      return 'Just now';
    } else if (diff < 3600000) { // Less than 1 hour
      return `${Math.floor(diff / 60000)}m ago`;
    } else if (diff < 86400000) { // Less than 1 day
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  };

  if (!isAuthenticated || user?.role !== 'admin') {
    return null; // Will redirect
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="bg-white rounded-xl shadow-lg overflow-hidden" style={{ height: '85vh' }}>
        <div className="flex h-full">
          {/* Conversations Sidebar */}
          <div className="w-1/3 border-r border-gray-200 flex flex-col">
            <div className="p-4 bg-gradient-to-r from-red-500 to-purple-500">
              <h2 className="text-xl font-bold text-white">Chat Moderation</h2>
              <p className="text-red-100 text-sm">Monitor and moderate all conversations</p>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex justify-center items-center h-32">
                  <LoadingSpinner />
                </div>
              ) : conversations.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  <p>No conversations found</p>
                </div>
              ) : (
                conversations.map((conversation) => (
                  <div
                    key={conversation.id}
                    onClick={() => selectConversation(conversation)}
                    className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
                      selectedConversation?.id === conversation.id ? 'bg-red-50 border-l-4 border-l-red-500' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <div className="text-sm font-medium text-gray-900">
                          {conversation.participant1_name} ↔ {conversation.participant2_name}
                        </div>
                        {conversation.participant1_banned && (
                          <span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded">Banned</span>
                        )}
                        {conversation.participant2_banned && (
                          <span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded">Banned</span>
                        )}
                      </div>
                      <div className="text-xs text-gray-400">
                        {conversation.updated_at && formatTime(conversation.updated_at)}
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 truncate mb-2">
                      {conversation.last_message || 'No messages yet'}
                    </p>
                    <div className="flex justify-between items-center text-xs text-gray-500">
                      <span>{conversation.message_count} messages</span>
                      {conversation.unread_count > 0 && (
                        <span className="bg-red-500 text-white px-2 py-1 rounded-full">
                          {conversation.unread_count} unread
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 flex flex-col">
            {selectedConversation ? (
              <>
                {/* Conversation Header */}
                <div className="p-4 bg-white border-b border-gray-200 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="text-sm">
                      <h3 className="font-semibold text-gray-900">
                        {selectedConversation.participant1_name} ↔ {selectedConversation.participant2_name}
                      </h3>
                      <p className="text-gray-500">
                        {selectedConversation.participant1_email} • {selectedConversation.participant2_email}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setShowDeleteModal(selectedConversation.id);
                      setDeleteType('conversation');
                    }}
                    className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition-colors"
                  >
                    Delete Conversation
                  </button>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.sender_id === selectedConversation.participant1_id ? 'justify-start' : 'justify-end'}`}
                    >
                      <div
                        className={`max-w-md px-4 py-2 rounded-lg relative group ${
                          message.sender_id === selectedConversation.participant1_id
                            ? 'bg-gray-200 text-gray-900'
                            : 'bg-blue-500 text-white'
                        }`}
                      >
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="text-xs font-medium">
                            {message.sender_name} ({message.sender_email})
                          </span>
                          {message.sender_banned && (
                            <span className="px-1 py-0.5 text-xs bg-red-500 text-white rounded">BANNED</span>
                          )}
                        </div>
                        <p className="text-sm">{message.content}</p>
                        <p className={`text-xs mt-1 ${
                          message.sender_id === selectedConversation.participant1_id ? 'text-gray-500' : 'text-blue-100'
                        }`}>
                          {formatTime(message.created_at)}
                        </p>

                        {/* Admin delete button - shows on hover */}
                        <button
                          onClick={() => {
                            setShowDeleteModal(message.id);
                            setDeleteType('message');
                          }}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                          title="Delete message"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}

                  {messages.length === 0 && (
                    <div className="text-center text-gray-500 py-8">
                      No messages in this conversation
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Select a conversation</h3>
                  <p className="text-gray-500">Choose a conversation from the sidebar to view messages</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold mb-4 text-red-600">
              Delete {deleteType === 'message' ? 'Message' : 'Conversation'}
            </h3>
            <p className="text-gray-700 mb-6">
              {deleteType === 'message'
                ? 'Are you sure you want to delete this message? This action cannot be undone.'
                : 'Are you sure you want to delete this entire conversation? All messages will be permanently deleted. This action cannot be undone.'
              }
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => deleteType === 'message'
                  ? handleDeleteMessage(showDeleteModal)
                  : handleDeleteConversation(showDeleteModal)
                }
                disabled={actionLoading}
                className="flex-1 bg-red-500 text-white py-2 rounded-lg font-semibold hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {actionLoading ? (
                  <>
                    <LoadingSpinner size="small" className="mr-2" />
                    Deleting...
                  </>
                ) : (
                  `Delete ${deleteType === 'message' ? 'Message' : 'Conversation'}`
                )}
              </button>
              <button
                onClick={() => setShowDeleteModal(null)}
                disabled={actionLoading}
                className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg font-semibold hover:bg-gray-300 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
