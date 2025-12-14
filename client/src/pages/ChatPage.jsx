import { useState, useEffect, useRef } from 'react';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { io } from 'socket.io-client';
import LoadingSpinner from '../components/LoadingSpinner';
import Avatar from '../components/Avatar';
import { fetchChatUnreadCount, fetchConversations, setUnreadCount } from '../store/slices/chatSlice';

export default function ChatPage() {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const { conversations, unreadCount, isLoading, error } = useAppSelector((state) => state.chat);
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [socket, setSocket] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set());

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    // Check if user is banned
    if (user?.is_banned) {
      navigate('/');
      return;
    }

    dispatch(fetchConversations());
    dispatch(fetchChatUnreadCount());
  }, [isAuthenticated, user, navigate]);

  // Setup Socket.IO connection
  useEffect(() => {
    if (!user?.id) return;

    // Get token from localStorage (set during login) or try to extract from cookies
    const token = localStorage.getItem('token') ||
                  (document.cookie.split(';').find(c => c.trim().startsWith('token='))?.split('=')[1]);

    console.log('🔌 Attempting Socket.IO connection with token:', token ? 'Token present' : 'No token');

    // If no token is available, redirect to login
    if (!token) {
      console.warn('⚠️ No authentication token found, redirecting to login');
      navigate('/login');
      return;
    }

    const newSocket = io('http://localhost:4000/chat', {
      auth: {
        token: token
      }
    });

    newSocket.on('connect', () => {
      console.log('✅ Connected to chat server');
    });

    newSocket.on('disconnect', (reason) => {
      console.log('❌ Disconnected from chat server:', reason);
    });

    newSocket.on('connect_error', (error) => {
      console.error('🚫 Socket.IO connection error:', error);
    });

    newSocket.on('new_message', (messageData) => {
      console.log('New message received:', messageData);

      // Only process if this message is NOT from the current user (received message)
      if (messageData.sender_id !== user?.id) {
        // Add message to current conversation if it's the selected one
        if (selectedConversation?.id === messageData.conversation_id) {
          setMessages(prev => {
            // Check if message already exists to prevent duplicates
            const messageExists = prev.some(msg => msg.id === messageData.id);
            if (messageExists) {
              console.log('Message already exists, skipping duplicate');
              return prev;
            }
            return [...prev, messageData];
          });
        }

        // Dispatch Redux action to update conversation and unread counts (only for received messages)
        dispatch({
          type: 'chat/addNewMessage',
          payload: messageData
        });
      } else {
        // Message from current user - just add to messages if conversation is open, but don't update unread count
        if (selectedConversation?.id === messageData.conversation_id) {
          setMessages(prev => {
            const messageExists = prev.some(msg => msg.id === messageData.id);
            if (messageExists) {
              return prev;
            }
            return [...prev, messageData];
          });
        }
        // Update conversation last message without incrementing unread count
        dispatch({
          type: 'chat/updateConversation',
          payload: {
            conversationId: messageData.conversation_id,
            updates: {
              last_message: messageData.content,
              last_message_at: messageData.created_at,
              updated_at: messageData.created_at,
            }
          }
        });
      }
    });

    newSocket.on('user_status_changed', (data) => {
      setOnlineUsers(prev => {
        const newSet = new Set(prev);
        if (data.isOnline) {
          newSet.add(data.userId);
        } else {
          newSet.delete(data.userId);
        }
        return newSet;
      });
    });

    newSocket.on('user_typing', (data) => {
      if (selectedConversation?.id === data.conversationId) {
        setIsTyping(data.isTyping);
      }
    });

    newSocket.on('unread_count_updated', (data) => {
      console.log('Unread count updated:', data.unreadCount);
      dispatch(setUnreadCount(data.unreadCount));
    });

    newSocket.on('error', (error) => {
      console.error('Socket error:', error);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user?.id]);

  // Join conversation room when selected
  useEffect(() => {
    if (socket && selectedConversation) {
      socket.emit('join_conversation', { conversationId: selectedConversation.id });
    }
  }, [socket, selectedConversation]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);


  const fetchMessages = async (conversationId) => {
    try {
      const response = await axios.get(`/api/chat/conversations/${conversationId}/messages`);
      if (response.data.success) {
        setMessages(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const selectConversation = async (conversation) => {
    setSelectedConversation(conversation);
    await fetchMessages(conversation.id);

    // Mark messages as read
    try {
      await axios.post(`/api/chat/conversations/${conversation.id}/read`);
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation || !socket) return;

    console.log('🗣️ Sending message:', {
      conversationId: selectedConversation.id,
      content: newMessage.trim(),
      socketConnected: socket.connected
    });

    try {
      const messageData = {
        conversationId: selectedConversation.id,
        content: newMessage.trim()
      };

      socket.emit('send_message', messageData);
      setNewMessage('');

      // Stop typing indicator
      socket.emit('typing_stop', { conversationId: selectedConversation.id });
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

    } catch (error) {
      console.error('❌ Error sending message:', error);
    }
  };

  const handleTyping = () => {
    if (!socket || !selectedConversation) return;

    socket.emit('typing_start', { conversationId: selectedConversation.id });

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing_stop', { conversationId: selectedConversation.id });
    }, 1000);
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
      return date.toLocaleDateString();
    }
  };

  if (!isAuthenticated) {
    return null; // Will redirect
  }

  if (user?.is_banned) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <h2 className="text-xl font-bold text-red-800 mb-2">Chat Unavailable</h2>
          <p className="text-red-600">Your account has been suspended. Contact support for more information.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden h-screen max-h-screen">
          <div className="flex h-full">
            {/* Conversations Sidebar */}
            <div className="w-80 border-r border-gray-200 flex flex-col bg-gray-50">
              <div className="p-6 bg-gradient-to-r from-teal-500 to-blue-600">
                <h1 className="text-2xl font-bold text-white mb-1">Messages</h1>
                <p className="text-teal-100 text-sm">Connect with other users</p>
              </div>

              <div className="flex-1 overflow-y-auto">
                {isLoading && (
                  <div className="flex justify-center items-center h-32">
                    <LoadingSpinner />
                  </div>
                )}

                {error && !isLoading && (
                  <div className="p-4 text-center">
                    <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                    </div>
                    <p className="text-red-600 font-medium mb-2">Failed to load conversations</p>
                    <p className="text-gray-500 text-sm mb-4">{error}</p>
                    <button
                      onClick={() => dispatch(fetchConversations())}
                      className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                    >
                      Try Again
                    </button>
                  </div>
                )}

                {!isLoading && !error && conversations.length === 0 && (
                  <div className="p-4 text-center text-gray-500">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                    </div>
                    <p className="font-medium mb-1">No conversations yet</p>
                    <p className="text-sm">Start chatting by visiting user profiles!</p>
                  </div>
                )}

                {!isLoading && !error && conversations.length > 0 && (
                  <div>
                    {conversations.map((conversation) => (
                      <div
                        key={conversation.id}
                        onClick={() => selectConversation(conversation)}
                        className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-white transition-all duration-200 ${
                          selectedConversation?.id === conversation.id
                            ? 'bg-teal-50 border-l-4 border-l-teal-500 shadow-sm'
                            : 'hover:shadow-sm'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <div className="relative">
                            <Avatar
                              src={conversation.other_participant_avatar}
                              alt={conversation.other_participant_name}
                              size={48}
                            />
                            {onlineUsers.has(conversation.other_participant_id) && (
                              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full animate-pulse"></div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <p className="font-semibold text-gray-900 truncate">
                                {conversation.other_participant_name}
                              </p>
                              <div className="flex items-center space-x-2">
                                {conversation.unread_count > 0 && (
                                  <span className="bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
                                    {conversation.unread_count > 99 ? '99+' : conversation.unread_count}
                                  </span>
                                )}
                                <span className="text-xs text-gray-400">
                                  {conversation.updated_at && formatTime(conversation.updated_at)}
                                </span>
                              </div>
                            </div>
                            <p className={`text-sm truncate ${
                              conversation.unread_count > 0
                                ? 'text-gray-900 font-medium'
                                : 'text-gray-500'
                            }`}>
                              {conversation.last_message || 'No messages yet'}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

          {/* Chat Area */}
          <div className="flex-1 flex flex-col">
            {selectedConversation ? (
              <div>
                {/* Chat Header */}
                <div className="p-6 bg-gradient-to-r from-gray-50 to-white border-b border-gray-200 flex items-center space-x-4 shadow-sm">
                  <Avatar
                    src={selectedConversation.other_participant_avatar}
                    alt={selectedConversation.other_participant_name}
                    size={48}
                  />
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-900 text-lg">
                      {selectedConversation.other_participant_name}
                    </h3>
                    <div className="flex items-center space-x-2">
                      <div className={`w-2 h-2 rounded-full ${
                        onlineUsers.has(selectedConversation.other_participant_id)
                          ? 'bg-green-500 animate-pulse'
                          : 'bg-gray-400'
                      }`}></div>
                      <p className="text-sm text-gray-600">
                        {onlineUsers.has(selectedConversation.other_participant_id) ? 'Online' : 'Offline'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gradient-to-b from-gray-50 to-white">
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                      </div>
                      <p className="text-gray-500 font-medium mb-2">Start the conversation!</p>
                      <p className="text-gray-400 text-sm">Send a message to begin chatting</p>
                    </div>
                  ) : (
                    <div>
                      {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex items-end space-x-3 ${message.sender_id === user.id ? 'justify-end' : 'justify-start'}`}
                      >
                        {message.sender_id !== user.id && (
                          <Avatar
                            src={message.sender_avatar}
                            alt={message.sender_name}
                            size={36}
                            className="flex-shrink-0 mb-1"
                          />
                        )}
                        <div className={`flex flex-col ${message.sender_id === user.id ? 'items-end' : 'items-start'} max-w-xs lg:max-w-md`}>
                          {message.sender_id !== user.id && (
                            <span className="text-xs text-gray-500 mb-1 px-1">
                              {message.sender_name}
                            </span>
                          )}
                          <div
                            className={`px-4 py-3 rounded-2xl shadow-sm ${
                              message.sender_id === user.id
                                ? 'bg-gradient-to-r from-teal-500 to-blue-600 text-white rounded-br-md'
                                : 'bg-white text-gray-900 border border-gray-200 rounded-bl-md'
                            }`}
                          >
                            <p className="text-sm leading-relaxed">{message.content}</p>
                          </div>
                          <span className={`text-xs mt-1 px-1 ${
                            message.sender_id === user.id ? 'text-gray-400' : 'text-gray-500'
                          }`}>
                            {formatTime(message.created_at)}
                          </span>
                        </div>
                        {message.sender_id === user.id && (
                          <Avatar
                            src={message.sender_avatar}
                            alt={message.sender_name}
                            size={36}
                            className="flex-shrink-0 mb-1"
                          />
                        )}
                      </div>
                    ))}
                    </div>
                  )}

                  {/* Typing Indicator */}
                  {isTyping && (
                    <div className="flex justify-start">
                      <div className="bg-gray-200 text-gray-900 px-4 py-2 rounded-lg">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input */}
                <div className="p-6 border-t border-gray-200 bg-white">
                  <form onSubmit={sendMessage} className="flex items-end space-x-3">
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => {
                          setNewMessage(e.target.value);
                          handleTyping();
                        }}
                        placeholder="Type your message..."
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent resize-none"
                        maxLength={1000}
                        disabled={user?.is_banned}
                      />
                      {user?.is_banned && (
                        <div className="absolute inset-0 bg-gray-100 bg-opacity-75 rounded-xl flex items-center justify-center">
                          <span className="text-sm text-gray-500">Chat unavailable</span>
                        </div>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={!newMessage.trim() || user?.is_banned}
                      className="px-6 py-3 bg-gradient-to-r from-teal-500 to-blue-600 text-white rounded-xl hover:from-teal-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl flex items-center space-x-2"
                    >
                      <span>Send</span>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-gray-50 to-white">
                <div className="text-center max-w-md px-8">
                  <div className="w-20 h-20 bg-gradient-to-r from-teal-100 to-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <svg className="w-10 h-10 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">Select a conversation</h3>
                  <p className="text-gray-600 leading-relaxed">
                    Choose a conversation from the sidebar to start chatting with other users
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}
