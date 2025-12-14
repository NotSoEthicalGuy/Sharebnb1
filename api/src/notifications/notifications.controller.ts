import {
  Controller,
  Get,
  Put,
  Delete,
  Param,
  UseGuards,
  ParseIntPipe,
  Query,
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
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BanGuard } from '../auth/ban.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard, BanGuard)
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Get my notifications', description: 'Get all notifications for the authenticated user' })
  @ApiQuery({ name: 'unreadOnly', required: false, type: Boolean, description: 'Filter to show only unread notifications' })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Notifications retrieved successfully',
  })
  async getMyNotifications(
    @CurrentUser() user: any,
    @Query('unreadOnly') unreadOnly?: string,
  ) {
    const unread = unreadOnly === 'true';
    const notifications = await this.notificationsService.findByUser(user.id, unread);
    const unreadCount = await this.notificationsService.getUnreadCount(user.id);

    return {
      success: true,
      data: notifications,
      unreadCount,
    };
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count', description: 'Get the count of unread notifications' })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Unread count retrieved successfully',
  })
  async getUnreadCount(@CurrentUser() user: any) {
    const count = await this.notificationsService.getUnreadCount(user.id);
    return {
      success: true,
      data: { count },
    };
  }

  @Put(':id/read')
  @ApiOperation({ summary: 'Mark notification as read', description: 'Mark a specific notification as read' })
  @ApiParam({ name: 'id', description: 'Notification ID', type: Number })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Notification marked as read',
  })
  async markAsRead(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
  ) {
    const notification = await this.notificationsService.markAsRead(id, user.id);
    return {
      success: true,
      message: 'Notification marked as read',
      data: notification,
    };
  }

  @Put('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read', description: 'Mark all notifications as read for the authenticated user' })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'All notifications marked as read',
  })
  async markAllAsRead(@CurrentUser() user: any) {
    const notifications = await this.notificationsService.markAllAsRead(user.id);
    return {
      success: true,
      message: 'All notifications marked as read',
      data: { count: notifications.length },
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete notification', description: 'Delete a specific notification' })
  @ApiParam({ name: 'id', description: 'Notification ID', type: Number })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Notification deleted successfully',
  })
  async delete(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
  ) {
    await this.notificationsService.delete(id, user.id);
    return {
      success: true,
      message: 'Notification deleted successfully',
    };
  }
}

