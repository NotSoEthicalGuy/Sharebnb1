import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BanGuard } from '../auth/ban.guard';

interface AuthenticatedSocket extends Socket {
  userId?: number;
  user?: any;
}

@WebSocketGateway({
  cors: {
    origin: 'http://localhost:5173',
    credentials: true,
  },
  namespace: '/chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);
  private connectedUsers = new Map<number, string>(); // userId -> socketId

  constructor(
    private chatService: ChatService,
    private jwtService: JwtService,
  ) { }

  async handleConnection(client: AuthenticatedSocket, ...args: any[]) {
    try {
      // Extract token from handshake auth (sent by frontend)
      const token = client.handshake.auth?.token;

      console.log('🔌 Socket.IO connection attempt:', {
        hasToken: !!token,
        tokenLength: token?.length,
        handshakeAuth: client.handshake.auth,
        handshakeHeaders: !!client.handshake.headers,
        fullHandshake: {
          auth: client.handshake.auth,
          headers: client.handshake.headers
        }
      });

      if (!token) {
        console.warn('❌ Connection rejected: No token provided');
        this.logger.warn('Connection rejected: No token provided');
        client.disconnect();
        return;
      }

      // Validate JWT token and extract user info
      let user: any;
      try {
        user = this.jwtService.verify(token);
        console.log('✅ Token verified successfully:', {
          id: user.id,
          email: user.email,
          role: user.role,
          is_banned: user.is_banned
        });
      } catch (error) {
        console.error('❌ Token verification failed:', error.message);
        this.logger.error('Token verification failed:', error.message);
        client.emit('error', { message: 'Invalid authentication token' });
        client.disconnect();
        return;
      }

      if (!user) {
        console.warn('❌ Connection rejected: Invalid token');
        this.logger.warn('Connection rejected: Invalid token');
        client.disconnect();
        return;
      }

      // Check if user is banned
      if (user.is_banned) {
        this.logger.warn(`Connection rejected: User ${user.id} is banned`);
        client.emit('error', { message: 'Your account has been suspended' });
        client.disconnect();
        return;
      }

      client.userId = user.id;
      client.user = user;

      // Store the connection
      this.connectedUsers.set(user.id, client.id);

      this.logger.log(`User ${user.id} connected to chat`);

      // Send online status to user's conversation participants
      await this.notifyUserOnlineStatus(user.id, true);

    } catch (error) {
      this.logger.error('Connection error:', error);
      client.disconnect();
    }
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    if (client.userId) {
      this.connectedUsers.delete(client.userId);
      this.logger.log(`User ${client.userId} disconnected from chat`);

      // Send offline status to user's conversation participants
      await this.notifyUserOnlineStatus(client.userId, false);
    }
  }

  @SubscribeMessage('join_conversation')
  async handleJoinConversation(
    @MessageBody() data: { conversationId: number },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    if (!client.userId) return;

    try {
      const { conversationId } = data;

      // Verify user has access to this conversation
      await this.chatService.getConversationById(conversationId, client.userId);

      // Join the conversation room
      client.join(`conversation_${conversationId}`);

      this.logger.log(`User ${client.userId} joined conversation ${conversationId}`);

      // Send confirmation
      client.emit('joined_conversation', { conversationId });

    } catch (error) {
      this.logger.error('Join conversation error:', error);
      client.emit('error', { message: 'Failed to join conversation' });
    }
  }

  @SubscribeMessage('leave_conversation')
  handleLeaveConversation(
    @MessageBody() data: { conversationId: number },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    if (!client.userId) return;

    const { conversationId } = data;

    // Leave the conversation room
    client.leave(`conversation_${conversationId}`);

    this.logger.log(`User ${client.userId} left conversation ${conversationId}`);
  }

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @MessageBody() data: { conversationId: number; content: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    if (!client.userId) return;

    try {
      const { conversationId, content } = data;

      console.log(`💬 User ${client.userId} sending message to conversation ${conversationId}: "${content.substring(0, 50)}${content.length > 50 ? '...' : ''}"`);

      // Send message through service
      const result = await this.chatService.sendMessage(conversationId, client.userId, content);

      // Get updated conversation info
      const conversation = await this.chatService.getConversationById(conversationId, client.userId);

      // Prepare message data for broadcasting
      const messageData = {
        ...result.message,
        sender_name: client.user.name,
        sender_avatar: client.user.avatar,
        conversation: {
          id: conversationId,
          other_participant_name: conversation.other_participant_name,
          other_participant_avatar: conversation.other_participant_avatar,
        },
      };

      // Send message to sender directly so they can see their own message immediately
      client.emit('new_message', messageData);

      // Send message to recipient (excluding sender from room broadcast)
      // Broadcast to room but exclude sender to prevent them from receiving their own message as "new"
      client.to(`conversation_${conversationId}`).emit('new_message', messageData);

      // Also send directly to recipient if they're online (in case they're not in the room)
      if (result.recipientId && this.connectedUsers.has(result.recipientId)) {
        const recipientSocketId = this.connectedUsers.get(result.recipientId);
        console.log(`📡 Sending message to recipient ${result.recipientId} (socket: ${recipientSocketId})`);
        
        // Send conversation update for UI updates (like updating conversation list)
        this.server.to(recipientSocketId).emit('conversation_updated', {
          conversationId,
          lastMessage: content,
          lastMessageAt: result.message.created_at,
        });
        
        // Send unread count update for notification badge (ONLY to recipient, not sender)
        const recipientUnreadCount = await this.chatService.getTotalUnreadCount(result.recipientId);
        this.server.to(recipientSocketId).emit('unread_count_updated', {
          unreadCount: recipientUnreadCount,
        });
      } else {
        console.log(`📡 Recipient ${result.recipientId} not online, message will be delivered when they connect`);
      }

      this.logger.log(`✅ Message sent in conversation ${conversationId} by user ${client.userId}`);

    } catch (error) {
      this.logger.error('Send message error:', error);
      client.emit('error', { message: 'Failed to send message' });
    }
  }

  @SubscribeMessage('mark_messages_read')
  async handleMarkMessagesRead(
    @MessageBody() data: { conversationId: number },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    if (!client.userId) return;

    try {
      const { conversationId } = data;

      await this.chatService.markMessagesAsRead(conversationId, client.userId);

      // Notify other participants that messages were read
      this.server.to(`conversation_${conversationId}`).emit('messages_read', {
        conversationId,
        readBy: client.userId,
      });

      // Send updated unread count to the user who marked messages as read
      const userUnreadCount = await this.chatService.getTotalUnreadCount(client.userId);
      client.emit('unread_count_updated', {
        unreadCount: userUnreadCount,
      });

    } catch (error) {
      this.logger.error('Mark messages read error:', error);
      client.emit('error', { message: 'Failed to mark messages as read' });
    }
  }

  @SubscribeMessage('typing_start')
  handleTypingStart(
    @MessageBody() data: { conversationId: number },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    if (!client.userId) return;

    const { conversationId } = data;

    // Broadcast typing status to other participants
    client.to(`conversation_${conversationId}`).emit('user_typing', {
      conversationId,
      userId: client.userId,
      userName: client.user.name,
      isTyping: true,
    });
  }

  @SubscribeMessage('typing_stop')
  handleTypingStop(
    @MessageBody() data: { conversationId: number },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    if (!client.userId) return;

    const { conversationId } = data;

    // Broadcast typing status to other participants
    client.to(`conversation_${conversationId}`).emit('user_typing', {
      conversationId,
      userId: client.userId,
      userName: client.user.name,
      isTyping: false,
    });
  }

  /**
   * Notify conversation participants about online/offline status
   */
  private async notifyUserOnlineStatus(userId: number, isOnline: boolean) {
    try {
      const conversations = await this.chatService.getUserConversations(userId);

      for (const conversation of conversations) {
        const recipientId = conversation.other_participant_id;

        if (this.connectedUsers.has(recipientId)) {
          const recipientSocketId = this.connectedUsers.get(recipientId);
          this.server.to(recipientSocketId).emit('user_status_changed', {
            userId,
            isOnline,
            conversationId: conversation.id,
          });
        }
      }
    } catch (error) {
      this.logger.error('Error notifying online status:', error);
    }
  }
}
