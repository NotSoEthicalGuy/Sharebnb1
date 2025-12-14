import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// Async thunk to fetch chat unread count
export const fetchChatUnreadCount = createAsyncThunk(
  'chat/fetchUnreadCount',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get('/api/chat/unread-count');
      if (response.data && response.data.success) {
        return response.data.data.unreadCount;
      }
      return rejectWithValue('Failed to fetch chat unread count');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch chat unread count');
    }
  }
);

// Async thunk to fetch user conversations
export const fetchConversations = createAsyncThunk(
  'chat/fetchConversations',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get('/api/chat/conversations');
      if (response.data && response.data.success) {
        return response.data.data;
      }
      return rejectWithValue('Failed to fetch conversations');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch conversations');
    }
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    conversations: [],
    unreadCount: 0,
    isLoading: false,
    error: null,
    lastFetched: null,
  },
  reducers: {
    setUnreadCount: (state, action) => {
      state.unreadCount = action.payload;
    },
    updateConversation: (state, action) => {
      const { conversationId, updates } = action.payload;
      const conversation = state.conversations.find(c => c.id === conversationId);
      if (conversation) {
        Object.assign(conversation, updates);
      }
    },
    addNewMessage: (state, action) => {
      const messageData = action.payload;
      const conversation = state.conversations.find(c => c.id === messageData.conversation_id);
      if (conversation) {
        conversation.last_message = messageData.content;
        conversation.last_message_at = messageData.created_at;
        conversation.updated_at = messageData.created_at;
        // This action is only dispatched for received messages (not sent by current user)
        // So we always increment unread count here
        conversation.unread_count = (conversation.unread_count || 0) + 1;
        // Recalculate total unread count
        state.unreadCount = state.conversations.reduce((total, conv) => total + (conv.unread_count || 0), 0);
      }
    },
    markConversationRead: (state, action) => {
      const { conversationId } = action.payload;
      const conversation = state.conversations.find(c => c.id === conversationId);
      if (conversation) {
        conversation.unread_count = 0;
        // Recalculate total unread count
        state.unreadCount = state.conversations.reduce((total, conv) => total + (conv.unread_count || 0), 0);
      }
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch unread count
      .addCase(fetchChatUnreadCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload;
      })
      .addCase(fetchChatUnreadCount.rejected, (state, action) => {
        state.error = action.payload;
      })
      // Fetch conversations
      .addCase(fetchConversations.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.isLoading = false;
        state.conversations = action.payload;
        state.lastFetched = new Date().toISOString();
        // Calculate total unread count from conversations
        state.unreadCount = action.payload.reduce((total, conv) => total + (conv.unread_count || 0), 0);
      })
      .addCase(fetchConversations.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setUnreadCount,
  updateConversation,
  addNewMessage,
  markConversationRead,
  clearError
} = chatSlice.actions;

export default chatSlice.reducer;
