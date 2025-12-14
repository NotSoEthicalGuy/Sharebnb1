import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  UseGuards,
  NotFoundException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiCookieAuth,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AdminGuard } from '../auth/admin.guard';
import { UsersService } from '../users/users.service';
import { PropertiesService } from '../properties/properties.service';
import { BookingsService } from '../bookings/bookings.service';
import { ReviewsService } from '../reviews/reviews.service';


@ApiTags('admin')
@Controller('admin')
@UseGuards(AdminGuard)
@ApiCookieAuth('token')
@ApiBearerAuth('JWT-auth')
export class AdminController {
  constructor(
    private usersService: UsersService,
    private propertiesService: PropertiesService,
    private bookingsService: BookingsService,
    private reviewsService: ReviewsService,
  ) { }

  // ==================== USER MANAGEMENT ====================

  @Get('users')
  @ApiOperation({ summary: 'Get all users', description: 'Retrieve all users (admin only)' })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  async getAllUsers() {
    const users = await this.usersService.getAll();
    return {
      success: true,
      data: users,
    };
  }

  @Get('users/:id')
  @ApiOperation({ summary: 'Get user by ID', description: 'Retrieve a specific user by ID (admin only)' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number })
  @ApiResponse({ status: 200, description: 'User retrieved successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserById(@Param('id', ParseIntPipe) id: number) {
    const user = await this.usersService.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return {
      success: true,
      data: user,
    };
  }

  @Post('users')
  @ApiOperation({ summary: 'Create user', description: 'Create a new user (admin only)' })
  @ApiResponse({ status: 201, description: 'User created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async createUser(@Body() userData: { name: string; email: string; password: string; phone?: string; bio?: string; is_host?: boolean; role?: string }) {
    const { name, email, password, phone, bio, is_host, role } = userData;

    if (!name || !email || !password) {
      throw new NotFoundException('Name, email, and password are required');
    }

    const user = await this.usersService.create({
      name,
      email,
      password,
      phone,
      bio,
      is_host,
    });

    // Update role if provided
    if (role) {
      await this.usersService.updateRole(user.id, role);
      const updatedUser = await this.usersService.findById(user.id);
      return {
        success: true,
        message: 'User created successfully',
        data: updatedUser,
      };
    }

    return {
      success: true,
      message: 'User created successfully',
      data: user,
    };
  }

  @Put('users/:id')
  @ApiOperation({ summary: 'Update user', description: 'Update user information including role (admin only)' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number })
  @ApiResponse({ status: 200, description: 'User updated successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateUser(
    @Param('id', ParseIntPipe) id: number,
    @Body() userData: { name?: string; email?: string; phone?: string; bio?: string; is_host?: boolean; is_verified?: boolean; role?: string },
  ) {
    const { role, ...updateData } = userData;

    // Update user fields
    if (Object.keys(updateData).length > 0) {
      await this.usersService.update(id, updateData);
    }

    // Update role if provided
    if (role) {
      await this.usersService.updateRole(id, role);
    }

    const updatedUser = await this.usersService.findById(id);
    return {
      success: true,
      message: 'User updated successfully',
      data: updatedUser,
    };
  }

  @Post('users/:id/ban')
  @ApiOperation({ summary: 'Ban user', description: 'Ban a user from the platform (admin only)' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number })
  @ApiResponse({ status: 200, description: 'User banned successfully' })
  @ApiResponse({ status: 403, description: 'Cannot ban admin users' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async banUser(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { reason: string },
  ) {
    const { reason } = body;
    if (!reason || reason.trim().length === 0) {
      throw new NotFoundException('Ban reason is required');
    }

    const result = await this.usersService.banUser(id, reason.trim());
    return {
      success: true,
      message: 'User banned successfully',
      data: result,
    };
  }

  @Post('users/:id/unban')
  @ApiOperation({ summary: 'Unban user', description: 'Remove ban from a user (admin only)' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number })
  @ApiResponse({ status: 200, description: 'User unbanned successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async unbanUser(@Param('id', ParseIntPipe) id: number) {
    const result = await this.usersService.unbanUser(id);
    return {
      success: true,
      message: 'User unbanned successfully',
      data: result,
    };
  }

  @Delete('users/:id')
  @ApiOperation({ summary: 'Delete user', description: 'Delete a user (admin only)' })
  @ApiParam({ name: 'id', description: 'User ID', type: Number })
  @ApiResponse({ status: 200, description: 'User deleted successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async deleteUser(@Param('id', ParseIntPipe) id: number) {
    await this.usersService.deleteUser(id);
    return {
      success: true,
      message: 'User deleted successfully',
    };
  }

  // ==================== PROPERTY MANAGEMENT ====================

  @Get('properties')
  @ApiOperation({ summary: 'Get all properties', description: 'Retrieve all properties including inactive ones (admin only)' })
  @ApiResponse({ status: 200, description: 'Properties retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  async getAllProperties() {
    const properties = await this.propertiesService.getAll(true);
    return {
      success: true,
      data: properties,
    };
  }

  @Get('properties/:id')
  @ApiOperation({ summary: 'Get property by ID', description: 'Retrieve a specific property by ID including inactive ones (admin only)' })
  @ApiParam({ name: 'id', description: 'Property ID', type: Number })
  @ApiResponse({ status: 200, description: 'Property retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Property not found' })
  async getPropertyById(@Param('id', ParseIntPipe) id: number) {
    const property = await this.propertiesService.findByIdForAdmin(id);
    if (!property) {
      throw new NotFoundException('Property not found');
    }

    const images = await this.propertiesService.getPropertyImages(id);
    return {
      success: true,
      data: {
        ...property,
        images,
      },
    };
  }

  @Put('properties/:id')
  @ApiOperation({ summary: 'Update property', description: 'Update property information including is_active status (admin only)' })
  @ApiParam({ name: 'id', description: 'Property ID', type: Number })
  @ApiResponse({ status: 200, description: 'Property updated successfully' })
  @ApiResponse({ status: 404, description: 'Property not found' })
  async updateProperty(
    @Param('id', ParseIntPipe) id: number,
    @Body() propertyData: any,
  ) {
    const property = await this.propertiesService.adminUpdate(id, propertyData);
    return {
      success: true,
      message: 'Property updated successfully',
      data: property,
    };
  }

  @Delete('properties/:id')
  @ApiOperation({ summary: 'Delete property', description: 'Permanently delete a property (admin only)' })
  @ApiParam({ name: 'id', description: 'Property ID', type: Number })
  @ApiResponse({ status: 200, description: 'Property deleted successfully' })
  @ApiResponse({ status: 404, description: 'Property not found' })
  async deleteProperty(@Param('id', ParseIntPipe) id: number) {
    await this.propertiesService.adminDelete(id);
    return {
      success: true,
      message: 'Property deleted successfully',
    };
  }

  // ==================== BOOKING MANAGEMENT ====================

  @Get('bookings')
  @ApiOperation({ summary: 'Get all bookings', description: 'Retrieve all bookings (admin only)' })
  @ApiResponse({ status: 200, description: 'Bookings retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  async getAllBookings() {
    const bookings = await this.bookingsService.getAll();
    return {
      success: true,
      data: bookings,
    };
  }

  @Get('bookings/:id')
  @ApiOperation({ summary: 'Get booking by ID', description: 'Retrieve a specific booking by ID (admin only)' })
  @ApiParam({ name: 'id', description: 'Booking ID', type: Number })
  @ApiResponse({ status: 200, description: 'Booking retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  async getBookingById(@Param('id', ParseIntPipe) id: number) {
    const booking = await this.bookingsService.findById(id);
    if (!booking) {
      throw new NotFoundException('Booking not found');
    }
    return {
      success: true,
      data: booking,
    };
  }

  @Put('bookings/:id')
  @ApiOperation({ summary: 'Update booking', description: 'Update booking status (admin only)' })
  @ApiParam({ name: 'id', description: 'Booking ID', type: Number })
  @ApiResponse({ status: 200, description: 'Booking updated successfully' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  async updateBooking(
    @Param('id', ParseIntPipe) id: number,
    @Body() bookingData: { status: string; payment_status?: string },
  ) {
    const booking = await this.bookingsService.updateStatus(id, bookingData.status, bookingData.payment_status);
    return {
      success: true,
      message: 'Booking updated successfully',
      data: booking,
    };
  }

  @Delete('bookings/:id')
  @ApiOperation({ summary: 'Delete booking', description: 'Delete a booking (admin only)' })
  @ApiParam({ name: 'id', description: 'Booking ID', type: Number })
  @ApiResponse({ status: 200, description: 'Booking deleted successfully' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  async deleteBooking(@Param('id', ParseIntPipe) id: number) {
    await this.bookingsService.delete(id);
    return {
      success: true,
      message: 'Booking deleted successfully',
    };
  }

  // ==================== REVIEW MANAGEMENT ====================

  @Get('reviews')
  @ApiOperation({ summary: 'Get all reviews', description: 'Retrieve all reviews (admin only)' })
  @ApiResponse({ status: 200, description: 'Reviews retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  async getAllReviews() {
    const reviews = await this.reviewsService.getAll();
    return {
      success: true,
      data: reviews,
    };
  }

  @Get('reviews/:id')
  @ApiOperation({ summary: 'Get review by ID', description: 'Retrieve a specific review by ID (admin only)' })
  @ApiParam({ name: 'id', description: 'Review ID', type: Number })
  @ApiResponse({ status: 200, description: 'Review retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async getReviewById(@Param('id', ParseIntPipe) id: number) {
    const review = await this.reviewsService.findById(id);
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    return {
      success: true,
      data: review,
    };
  }

  @Put('reviews/:id')
  @ApiOperation({ summary: 'Update review', description: 'Update review content (admin only)' })
  @ApiParam({ name: 'id', description: 'Review ID', type: Number })
  @ApiResponse({ status: 200, description: 'Review updated successfully' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async updateReview(
    @Param('id', ParseIntPipe) id: number,
    @Body() reviewData: { rating?: number; review_text?: string },
  ) {
    const review = await this.reviewsService.adminUpdate(id, reviewData);
    return {
      success: true,
      message: 'Review updated successfully',
      data: review,
    };
  }

  @Delete('reviews/:id')
  @ApiOperation({ summary: 'Delete review', description: 'Delete a review (admin only)' })
  @ApiParam({ name: 'id', description: 'Review ID', type: Number })
  @ApiResponse({ status: 200, description: 'Review deleted successfully' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async deleteReview(@Param('id', ParseIntPipe) id: number) {
    // Admin can delete any review, so we don't strictly enforce reviewerId check here 
    // BUT the service method requires it. We might need a service method for admin deletion
    // or we fake the reviewerId if we really want to reuse the same method, but that's hacky.
    // Better: let's see reviewsService.delete implementation. 
    // It checks `existingReview.reviewer_id !== reviewerId`.
    // We should probably add an admin delete method to the service or bypass it directly via repo
    // For now I'll use a direct query in service or helper.
    // Actually, I'll update the Delete logic in the service to allow admin bypass or simply add a deleteForAdmin method.
    // Wait, I can't easily modify the service signature without breaking other things.
    // Let's add `adminDelete` to `ReviewsService`.

    // Changing plan slightly to add adminDelete to ReviewsService first.
    // But since I can't do that in this tool call, I will add the endpoint and assume I will fix the service in next step if needed.
    // Looking at `BookingsService.delete`, it's simple delete.
    // `ReviewsService.delete` checks for ownership.
    // I will add `adminDelete` to `ReviewsService` in a separate call before this one? No, I'm already in tool call generation.
    // I'll assume `adminDelete` exists and call it, then add it immediately after.

    await this.reviewsService.adminDelete(id);

    return {
      success: true,
      message: 'Review deleted successfully',
    };
  }
}

