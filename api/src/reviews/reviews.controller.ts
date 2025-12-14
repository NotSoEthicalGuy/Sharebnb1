import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  BadRequestException,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiCookieAuth,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BanGuard } from '../auth/ban.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

@ApiTags('reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private reviewsService: ReviewsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Create new review', description: 'Create a review for a completed booking' })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 201,
    description: 'Review created successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 403, description: 'Forbidden - can only review own bookings' })
  async create(@Body() body: CreateReviewDto, @CurrentUser() user: any) {
    const { property_id, booking_id, rating, review_text } = body;

    if (!property_id || !booking_id || !rating) {
      throw new BadRequestException('Property ID, booking ID, and rating are required');
    }

    if (rating < 0 || rating > 5) {
      throw new BadRequestException('Rating must be between 0 and 5');
    }

    const review = await this.reviewsService.create(
      { property_id, booking_id, rating, review_text },
      user.id,
    );

    return {
      success: true,
      message: 'Review created successfully',
      data: review,
    };
  }

  @Get('property/:propertyId')
  @ApiOperation({ summary: 'Get property reviews', description: 'Get all reviews for a specific property' })
  @ApiParam({ name: 'propertyId', description: 'Property ID', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Property reviews retrieved successfully',
  })
  async getPropertyReviews(@Param('propertyId', ParseIntPipe) propertyId: number) {
    const reviews = await this.reviewsService.findByProperty(propertyId);
    return {
      success: true,
      data: reviews,
    };
  }

  @Get('property/:propertyId/stats')
  @ApiOperation({ summary: 'Get property review statistics', description: 'Get aggregated review statistics for a property' })
  @ApiParam({ name: 'propertyId', description: 'Property ID', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Review statistics retrieved successfully',
  })
  async getPropertyStats(@Param('propertyId', ParseIntPipe) propertyId: number) {
    const stats = await this.reviewsService.getPropertyStats(propertyId);
    return {
      success: true,
      data: stats,
    };
  }

  @Get('user/:userId')
  @ApiOperation({ summary: 'Get user reviews', description: 'Get all reviews written by a specific user' })
  @ApiParam({ name: 'userId', description: 'User ID', type: Number })
  @ApiResponse({
    status: 200,
    description: 'User reviews retrieved successfully',
  })
  async getUserReviews(@Param('userId', ParseIntPipe) userId: number) {
    const reviews = await this.reviewsService.findByReviewer(userId);
    return {
      success: true,
      data: reviews,
    };
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Update review', description: 'Update an existing review (reviewer only)' })
  @ApiParam({ name: 'id', description: 'Review ID', type: Number })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Review updated successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - can only update own reviews' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateReviewDto,
    @CurrentUser() user: any,
  ) {
    const { rating, review_text } = body;

    if (rating !== undefined && (rating < 0 || rating > 5)) {
      throw new BadRequestException('Rating must be between 0 and 5');
    }

    const updatedReview = await this.reviewsService.update(id, { rating, review_text }, user.id);
    return {
      success: true,
      message: 'Review updated successfully',
      data: updatedReview,
    };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Delete review', description: 'Delete a review (reviewer only)' })
  @ApiParam({ name: 'id', description: 'Review ID', type: Number })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Review deleted successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - can only delete own reviews' })
  async delete(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any) {
    await this.reviewsService.delete(id, user.id);
    return {
      success: true,
      message: 'Review deleted successfully',
    };
  }
}

