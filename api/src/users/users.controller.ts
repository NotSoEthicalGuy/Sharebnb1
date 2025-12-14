import { Controller, Get, Param, ParseIntPipe, NotFoundException, BadRequestException, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiCookieAuth, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BanGuard } from '../auth/ban.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('users')
@Controller('users')
@UseGuards(JwtAuthGuard, BanGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('dashboard')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get user dashboard', description: 'Retrieve dashboard data for the authenticated user including bookings, properties, reviews, and statistics' })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Dashboard data retrieved successfully',
    schema: {
      example: {
        success: true,
        data: {
          user: {
            id: 1,
            name: 'John Doe',
            email: 'john@example.com',
            phone: '+1234567890',
            bio: 'Property owner',
            is_host: true,
            is_verified: true,
          },
          bookings: [],
          properties: [],
          reviews: [],
          totalBookings: 5,
          totalProperties: 2,
          totalRevenue: 1500.00,
          averageRating: 4.5,
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getDashboard(@CurrentUser() user: any) {
    try {
      const dashboardData = await this.usersService.getDashboardData(user.id);
      return {
        success: true,
        data: dashboardData,
      };
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      throw error; // Let the global exception filter handle it
    }
  }

  @Get(':id/profile-image')
  @ApiOperation({ summary: 'Get user profile image', description: 'Retrieve the profile image URL for a specific user' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Profile image URL retrieved successfully',
    schema: {
      example: {
        success: true,
        data: {
          id: 1,
          avatar: '/uploads/avatars/avatar-1234567890.jpg',
          avatarUrl: 'http://localhost:4000/uploads/avatars/avatar-1234567890.jpg',
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 400, description: 'Bad request - invalid user ID' })
  async getProfileImage(@Param('id', ParseIntPipe) id: number) {
    if (isNaN(id)) {
      throw new BadRequestException('Invalid user ID. User ID must be a number.');
    }

    const user = await this.usersService.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Build full URL for the avatar
    const baseUrl = process.env.API_BASE_URL || 'http://localhost:4000';
    const avatarUrl = user.avatar ? `${baseUrl}${user.avatar}` : null;

    return {
      success: true,
      data: {
        id: user.id,
        avatar: user.avatar,
        avatarUrl: avatarUrl,
      },
    };
  }
}

