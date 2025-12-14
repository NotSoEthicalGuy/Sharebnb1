import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  ParseIntPipe,
  Query,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiCookieAuth,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BanGuard } from '../auth/ban.guard';
import { AdminGuard } from '../auth/admin.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('chat')
@Controller('chat')
@UseGuards(JwtAuthGuard, BanGuard)
@ApiCookieAuth('token')
@ApiBearerAuth('JWT-auth')
export class ChatController {
  constructor(private chatService: ChatService) {}

  @Post('conversations')
  @ApiOperation({ summary: 'Create or get conversation with another user', description: 'Creates a new conversation or returns existing one between current user and specified user' })
  @ApiResponse({ status: 200, description: 'Conversation created or retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - invalid user or banned participants' })
  @ApiResponse({ status: 403, description: 'Forbidden - banned users cannot chat' })
  async createOrGetConversation(
    @Body() body: { otherUserId: number },
    @CurrentUser() user: any,
  ) {
    const { otherUserId } = body;

    if (!otherUserId || otherUserId === user.id) {
      throw new BadRequestException('Valid otherUserId is required');
    }

    const conversation = await this.chatService.createOrGetConversation(user.id, otherUserId);

    return {
      success: true,
      data: conversation,
    };
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get total unread message count', description: 'Get the total number of unread messages across all conversations for the current user' })
  @ApiResponse({ status: 200, description: 'Unread count retrieved successfully' })
  async getUnreadCount(@CurrentUser() user: any) {
    const unreadCount = await this.chatService.getTotalUnreadCount(user.id);
    return {
      success: true,
      data: {
        unreadCount,
      },
    };
  }

  @Get('conversations')
  @ApiOperation({ summary: 'Get user conversations', description: 'Retrieve all conversations for the authenticated user' })
  @ApiResponse({ status: 200, description: 'Conversations retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - banned users cannot access chat' })
  async getUserConversations(@CurrentUser() user: any) {
    const conversations = await this.chatService.getUserConversations(user.id);

    return {
      success: true,
      data: conversations,
    };
  }

  @Get('conversations/:id')
  @ApiOperation({ summary: 'Get conversation by ID', description: 'Retrieve a specific conversation with its details' })
  @ApiParam({ name: 'id', description: 'Conversation ID', type: Number })
  @ApiResponse({ status: 200, description: 'Conversation retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Conversation not found or access denied' })
  async getConversation(
    @Param('id', ParseIntPipe) conversationId: number,
    @CurrentUser() user: any,
  ) {
    const conversation = await this.chatService.getConversationById(conversationId, user.id);

    return {
      success: true,
      data: conversation,
    };
  }

  @Get('conversations/:id/messages')
  @ApiOperation({ summary: 'Get conversation messages', description: 'Retrieve messages for a specific conversation' })
  @ApiParam({ name: 'id', description: 'Conversation ID', type: Number })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of messages to retrieve (default: 50)' })
  @ApiQuery({ name: 'offset', required: false, description: 'Offset for pagination (default: 0)' })
  @ApiResponse({ status: 200, description: 'Messages retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Conversation not found or access denied' })
  async getConversationMessages(
    @Param('id', ParseIntPipe) conversationId: number,
    @CurrentUser() user: any,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const limitNum = limit ? parseInt(limit, 10) : 50;
    const offsetNum = offset ? parseInt(offset, 10) : 0;

    if (limitNum < 1 || limitNum > 100) {
      throw new BadRequestException('Limit must be between 1 and 100');
    }

    if (offsetNum < 0) {
      throw new BadRequestException('Offset must be non-negative');
    }

    const messages = await this.chatService.getConversationMessages(
      conversationId,
      user.id,
      limitNum,
      offsetNum,
    );

    return {
      success: true,
      data: messages,
    };
  }

  @Post('conversations/:id/messages')
  @ApiOperation({ summary: 'Send message', description: 'Send a message in a conversation' })
  @ApiParam({ name: 'id', description: 'Conversation ID', type: Number })
  @ApiResponse({ status: 201, description: 'Message sent successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - empty message' })
  @ApiResponse({ status: 404, description: 'Conversation not found or access denied' })
  async sendMessage(
    @Param('id', ParseIntPipe) conversationId: number,
    @Body() body: { content: string },
    @CurrentUser() user: any,
  ) {
    const { content } = body;

    if (!content || content.trim().length === 0) {
      throw new BadRequestException('Message content cannot be empty');
    }

    if (content.length > 1000) {
      throw new BadRequestException('Message content cannot exceed 1000 characters');
    }

    const result = await this.chatService.sendMessage(conversationId, user.id, content);

    return {
      success: true,
      message: 'Message sent successfully',
      data: result.message,
    };
  }

  @Post('conversations/:id/read')
  @ApiOperation({ summary: 'Mark messages as read', description: 'Mark all messages in a conversation as read for the current user' })
  @ApiParam({ name: 'id', description: 'Conversation ID', type: Number })
  @ApiResponse({ status: 200, description: 'Messages marked as read' })
  @ApiResponse({ status: 404, description: 'Conversation not found or access denied' })
  async markMessagesAsRead(
    @Param('id', ParseIntPipe) conversationId: number,
    @CurrentUser() user: any,
  ) {
    await this.chatService.markMessagesAsRead(conversationId, user.id);

    return {
      success: true,
      message: 'Messages marked as read',
    };
  }

  // ==================== ADMIN CHAT MODERATION ====================

  @Get('admin/conversations')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Admin: Get all conversations', description: 'Retrieve all conversations for moderation (admin only)' })
  @ApiResponse({ status: 200, description: 'Conversations retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  async getAllConversationsForAdmin() {
    const conversations = await this.chatService.getAllConversationsForAdmin();

    return {
      success: true,
      data: conversations,
    };
  }

  @Get('admin/conversations/:id/messages')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Admin: Get conversation messages', description: 'Retrieve all messages in any conversation for moderation (admin only)' })
  @ApiParam({ name: 'id', description: 'Conversation ID', type: Number })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of messages to retrieve (default: 50)' })
  @ApiQuery({ name: 'offset', required: false, description: 'Offset for pagination (default: 0)' })
  @ApiResponse({ status: 200, description: 'Messages retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  async getConversationMessagesForAdmin(
    @Param('id', ParseIntPipe) conversationId: number,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const limitNum = limit ? parseInt(limit, 10) : 50;
    const offsetNum = offset ? parseInt(offset, 10) : 0;

    if (limitNum < 1 || limitNum > 100) {
      throw new BadRequestException('Limit must be between 1 and 100');
    }

    if (offsetNum < 0) {
      throw new BadRequestException('Offset must be non-negative');
    }

    const messages = await this.chatService.getConversationMessagesForAdmin(
      conversationId,
      limitNum,
      offsetNum,
    );

    return {
      success: true,
      data: messages,
    };
  }

  @Delete('admin/messages/:id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Admin: Delete message', description: 'Delete any message from any conversation (admin only)' })
  @ApiParam({ name: 'id', description: 'Message ID', type: Number })
  @ApiResponse({ status: 200, description: 'Message deleted successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  @ApiResponse({ status: 404, description: 'Message not found' })
  async deleteMessageForAdmin(@Param('id', ParseIntPipe) messageId: number) {
    await this.chatService.deleteMessageForAdmin(messageId);

    return {
      success: true,
      message: 'Message deleted successfully',
    };
  }

  @Delete('admin/conversations/:id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Admin: Delete conversation', description: 'Delete an entire conversation and all its messages (admin only)' })
  @ApiParam({ name: 'id', description: 'Conversation ID', type: Number })
  @ApiResponse({ status: 200, description: 'Conversation deleted successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  async deleteConversationForAdmin(@Param('id', ParseIntPipe) conversationId: number) {
    await this.chatService.deleteConversationForAdmin(conversationId);

    return {
      success: true,
      message: 'Conversation deleted successfully',
    };
  }
}
