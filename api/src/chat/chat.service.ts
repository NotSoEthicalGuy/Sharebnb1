import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { Pool } from 'pg';

@Injectable()
export class ChatService {
  constructor(@Inject('DATABASE_POOL') private pool: Pool) { }

  /**
   * Create or get existing conversation between two users
   */
  async createOrGetConversation(userId1: number, userId2: number) {
    // Ensure consistent ordering (smaller ID first)
    const [participant1, participant2] = userId1 < userId2
      ? [userId1, userId2]
      : [userId2, userId1];

    // Check if users exist and are not banned
    await this.validateUsersForChat(participant1, participant2);

    // Try to find existing conversation
    const existingQuery = `
      SELECT * FROM conversations
      WHERE participant1_id = $1 AND participant2_id = $2
    `;

    const existing = await this.pool.query(existingQuery, [participant1, participant2]);

    if (existing.rows.length > 0) {
      return existing.rows[0];
    }

    // Create new conversation
    const createQuery = `
      INSERT INTO conversations (participant1_id, participant2_id, created_at, updated_at)
      VALUES ($1, $2, NOW(), NOW())
      RETURNING *
    `;

    const result = await this.pool.query(createQuery, [participant1, participant2]);
    return result.rows[0];
  }

  /**
   * Get all conversations for a user
   */
  async getUserConversations(userId: number) {
    const query = `
      SELECT
        c.*,
        CASE
          WHEN c.participant1_id = $1 THEN u2.name
          ELSE u1.name
        END as other_participant_name,
        CASE
          WHEN c.participant1_id = $1 THEN u2.avatar
          ELSE u1.avatar
        END as other_participant_avatar,
        CASE
          WHEN c.participant1_id = $1 THEN u2.id
          ELSE u1.id
        END as other_participant_id,
        (
          SELECT COUNT(*)
          FROM messages m
          WHERE m.conversation_id = c.id
            AND m.sender_id != $1
            AND m.is_read = FALSE
        ) as unread_count
      FROM conversations c
      JOIN users u1 ON c.participant1_id = u1.id
      JOIN users u2 ON c.participant2_id = u2.id
      WHERE (c.participant1_id = $1 OR c.participant2_id = $1)
        AND u1.is_banned = FALSE
        AND u2.is_banned = FALSE
      ORDER BY c.updated_at DESC
    `;

    const result = await this.pool.query(query, [userId]);
    return result.rows;
  }

  /**
   * Get messages for a conversation
   */
  async getConversationMessages(conversationId: number, userId: number, limit: number = 50, offset: number = 0) {
    // Verify user is participant in conversation
    await this.verifyConversationAccess(conversationId, userId);

    const query = `
      SELECT
        m.*,
        u.name as sender_name,
        u.avatar as sender_avatar
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.conversation_id = $1
      ORDER BY m.created_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await this.pool.query(query, [conversationId, limit, offset]);
    return result.rows.reverse(); // Return in chronological order
  }

  /**
   * Send a message in a conversation
   */
  async sendMessage(conversationId: number, senderId: number, content: string) {
    if (!content || content.trim().length === 0) {
      throw new BadRequestException('Message content cannot be empty');
    }

    // Verify user is participant and not banned
    await this.verifyConversationAccess(conversationId, senderId);

    const query = `
      INSERT INTO messages (conversation_id, sender_id, content, created_at)
      VALUES ($1, $2, $3, NOW())
      RETURNING *
    `;

    const result = await this.pool.query(query, [conversationId, senderId, content.trim()]);

    // Update conversation's last message and timestamp
    const updateConversationQuery = `
      UPDATE conversations
      SET
        last_message = $1,
        last_message_at = NOW(),
        updated_at = NOW()
      WHERE id = $2
    `;
    await this.pool.query(updateConversationQuery, [content.trim(), conversationId]);

    // Get the conversation with participant info for real-time updates
    const conversationQuery = `
      SELECT
        c.*,
        CASE
          WHEN c.participant1_id = $2 THEN c.participant2_id
          ELSE c.participant1_id
        END as recipient_id
      FROM conversations c
      WHERE c.id = $1
    `;

    const conversationResult = await this.pool.query(conversationQuery, [conversationId, senderId]);

    return {
      message: result.rows[0],
      recipientId: conversationResult.rows[0].recipient_id
    };
  }

  /**
   * Mark messages as read in a conversation
   */
  async markMessagesAsRead(conversationId: number, userId: number) {
    // Verify user is participant
    await this.verifyConversationAccess(conversationId, userId);

    const query = `
      UPDATE messages
      SET is_read = TRUE
      WHERE conversation_id = $1 AND sender_id != $2 AND is_read = FALSE
    `;

    await this.pool.query(query, [conversationId, userId]);
    return { success: true };
  }

  /**
   * Get total unread message count for a user
   */
  async getTotalUnreadCount(userId: number) {
    const query = `
      SELECT COUNT(*) as unread_count
      FROM messages m
      JOIN conversations c ON m.conversation_id = c.id
      WHERE (c.participant1_id = $1 OR c.participant2_id = $1)
        AND m.sender_id != $1
        AND m.is_read = FALSE
    `;

    const result = await this.pool.query(query, [userId]);
    return parseInt(result.rows[0].unread_count) || 0;
  }

  /**
   * Get conversation by ID with access check
   */
  async getConversationById(conversationId: number, userId: number) {
    const query = `
      SELECT
        c.*,
        CASE
          WHEN c.participant1_id = $2 THEN u2.name
          ELSE u1.name
        END as other_participant_name,
        CASE
          WHEN c.participant1_id = $2 THEN u2.avatar
          ELSE u1.avatar
        END as other_participant_avatar,
        CASE
          WHEN c.participant1_id = $2 THEN u2.id
          ELSE u1.id
        END as other_participant_id
      FROM conversations c
      JOIN users u1 ON c.participant1_id = u1.id
      JOIN users u2 ON c.participant2_id = u2.id
      WHERE c.id = $1 AND (c.participant1_id = $2 OR c.participant2_id = $2)
        AND u1.is_banned = FALSE
        AND u2.is_banned = FALSE
    `;

    const result = await this.pool.query(query, [conversationId, userId]);

    if (result.rows.length === 0) {
      throw new NotFoundException('Conversation not found or access denied');
    }

    return result.rows[0];
  }

  /**
   * Validate that both users exist and are not banned
   */
  private async validateUsersForChat(userId1: number, userId2: number) {
    const query = `
      SELECT id, name, is_banned, ban_reason
      FROM users
      WHERE id IN ($1, $2)
    `;

    const result = await this.pool.query(query, [userId1, userId2]);

    if (result.rows.length !== 2) {
      throw new NotFoundException('One or both users not found');
    }

    const bannedUsers = result.rows.filter(user => user.is_banned);
    if (bannedUsers.length > 0) {
      const userNames = bannedUsers.map(u => u.name).join(', ');
      throw new BadRequestException(`Cannot start chat: ${userNames} ${bannedUsers.length === 1 ? 'is' : 'are'} banned`);
    }
  }

  /**
   * Verify user has access to conversation
   */
  private async verifyConversationAccess(conversationId: number, userId: number) {
    const query = `
      SELECT c.id
      FROM conversations c
      JOIN users u1 ON c.participant1_id = u1.id
      JOIN users u2 ON c.participant2_id = u2.id
      WHERE c.id = $1 AND (c.participant1_id = $2 OR c.participant2_id = $2)
        AND u1.is_banned = FALSE
        AND u2.is_banned = FALSE
    `;

    const result = await this.pool.query(query, [conversationId, userId]);

    if (result.rows.length === 0) {
      throw new NotFoundException('Conversation not found or access denied');
    }
  }

  // ==================== ADMIN MODERATION METHODS ====================

  /**
   * Get all conversations for admin moderation
   */
  async getAllConversationsForAdmin() {
    const query = `
      SELECT
        c.*,
        u1.name as participant1_name,
        u1.email as participant1_email,
        u1.avatar as participant1_avatar,
        u2.name as participant2_name,
        u2.email as participant2_email,
        u2.avatar as participant2_avatar,
        u1.is_banned as participant1_banned,
        u2.is_banned as participant2_banned,
        (
          SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id
        ) as message_count,
        (
          SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.is_read = FALSE
        ) as unread_count
      FROM conversations c
      JOIN users u1 ON c.participant1_id = u1.id
      JOIN users u2 ON c.participant2_id = u2.id
      ORDER BY c.updated_at DESC
    `;

    const result = await this.pool.query(query);
    return result.rows;
  }

  /**
   * Get all messages in a conversation for admin
   */
  async getConversationMessagesForAdmin(conversationId: number, limit: number = 50, offset: number = 0) {
    // Verify conversation exists
    const conversationQuery = `
      SELECT c.*,
        u1.name as participant1_name, u1.email as participant1_email,
        u2.name as participant2_name, u2.email as participant2_email
      FROM conversations c
      JOIN users u1 ON c.participant1_id = u1.id
      JOIN users u2 ON c.participant2_id = u2.id
      WHERE c.id = $1
    `;

    const conversationResult = await this.pool.query(conversationQuery, [conversationId]);
    if (conversationResult.rows.length === 0) {
      throw new NotFoundException('Conversation not found');
    }

    // Get messages
    const messagesQuery = `
      SELECT
        m.*,
        u.name as sender_name,
        u.email as sender_email,
        u.avatar as sender_avatar,
        u.is_banned as sender_banned
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.conversation_id = $1
      ORDER BY m.created_at DESC
      LIMIT $2 OFFSET $3
    `;

    const messagesResult = await this.pool.query(messagesQuery, [conversationId, limit, offset]);

    return {
      conversation: conversationResult.rows[0],
      messages: messagesResult.rows.reverse(), // Return in chronological order
    };
  }

  /**
   * Delete a message (admin only)
   */
  async deleteMessageForAdmin(messageId: number) {
    const query = `
      DELETE FROM messages
      WHERE id = $1
      RETURNING id, conversation_id, sender_id, content
    `;

    const result = await this.pool.query(query, [messageId]);
    if (result.rows.length === 0) {
      throw new NotFoundException('Message not found');
    }

    // Update conversation's last message after deletion
    const conversationId = result.rows[0].conversation_id;
    await this.updateConversationLastMessage(conversationId);

    return result.rows[0];
  }

  /**
   * Delete an entire conversation (admin only)
   */
  async deleteConversationForAdmin(conversationId: number) {
    // First delete all messages in the conversation
    const deleteMessagesQuery = 'DELETE FROM messages WHERE conversation_id = $1';
    await this.pool.query(deleteMessagesQuery, [conversationId]);

    // Then delete the conversation
    const deleteConversationQuery = `
      DELETE FROM conversations
      WHERE id = $1
      RETURNING id, participant1_id, participant2_id
    `;

    const result = await this.pool.query(deleteConversationQuery, [conversationId]);
    if (result.rows.length === 0) {
      throw new NotFoundException('Conversation not found');
    }

    return result.rows[0];
  }

  /**
   * Update conversation's last message after message deletion
   */
  private async updateConversationLastMessage(conversationId: number) {
    // Get the most recent message for this conversation
    const latestMessageQuery = `
      SELECT content, created_at
      FROM messages
      WHERE conversation_id = $1
      ORDER BY created_at DESC
      LIMIT 1
    `;

    const latestMessage = await this.pool.query(latestMessageQuery, [conversationId]);

    // Update conversation
    const updateQuery = `
      UPDATE conversations
      SET
        last_message = $1,
        last_message_at = $2,
        updated_at = NOW()
      WHERE id = $3
    `;

    const lastMessage = latestMessage.rows.length > 0 ? latestMessage.rows[0].content : null;
    const lastMessageAt = latestMessage.rows.length > 0 ? latestMessage.rows[0].created_at : null;

    await this.pool.query(updateQuery, [lastMessage, lastMessageAt, conversationId]);
  }
}
