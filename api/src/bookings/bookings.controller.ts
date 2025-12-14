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
import { BookingsService } from './bookings.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BanGuard } from '../auth/ban.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PropertiesService } from '../properties/properties.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';
import { CalculatePriceDto } from './dto/calculate-price.dto';

@ApiTags('bookings')
@Controller('bookings')
export class BookingsController {
  constructor(
    private bookingsService: BookingsService,
    private propertiesService: PropertiesService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Create new booking', description: 'Create a new booking for a property' })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 201,
    description: 'Booking created successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed or property unavailable' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async create(@Body() body: CreateBookingDto, @CurrentUser() user: any) {
    const { property_id, check_in, check_out, guests, special_requests } = body;

    if (!property_id || !check_in || !check_out || !guests) {
      throw new BadRequestException(
        'Property ID, check-in date, check-out date, and number of guests are required',
      );
    }

    const booking = await this.bookingsService.create(
      { property_id, check_in, check_out, guests, special_requests },
      user.id,
    );

    return {
      success: true,
      message: 'Booking created successfully',
      data: booking,
    };
  }

  @Get()
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Get my bookings', description: 'Get all bookings for the authenticated user' })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Bookings retrieved successfully',
  })
  async getMyBookings(@CurrentUser() user: any) {
    const bookings = await this.bookingsService.findByGuest(user.id);
    return {
      success: true,
      data: bookings,
    };
  }

  @Get('property/:propertyId')
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Get property bookings', description: 'Get all bookings for a property (property owner only)' })
  @ApiParam({ name: 'propertyId', description: 'Property ID', type: Number })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Property bookings retrieved successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - only property owners can view bookings' })
  async getPropertyBookings(
    @Param('propertyId', ParseIntPipe) propertyId: number,
    @CurrentUser() user: any,
  ) {
    const property = await this.propertiesService.findById(propertyId);
    if (!property) {
      throw new BadRequestException('Property not found');
    }

    if (property.owner_id !== user.id) {
      throw new BadRequestException('Unauthorized: You can only view bookings for your own properties');
    }

    const bookings = await this.bookingsService.findByProperty(propertyId);
    return {
      success: true,
      data: bookings,
    };
  }

  @Put('accept/:id')
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Accept booking', description: 'Accept a pending booking request (property owner only)' })
  @ApiParam({ name: 'id', description: 'Booking ID', type: Number })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Booking accepted successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - only property owners can accept bookings' })
  async acceptBooking(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
  ) {
    const booking = await this.bookingsService.findById(id);
    if (!booking) {
      throw new BadRequestException('Booking not found');
    }

    if (booking.owner_id !== user.id) {
      throw new BadRequestException('Unauthorized: Only property owners can accept bookings');
    }

    if (booking.status !== 'pending') {
      throw new BadRequestException(`Cannot accept booking with status: ${booking.status}`);
    }

    const updatedBooking = await this.bookingsService.acceptBooking(id, user.id);
    return {
      success: true,
      message: 'Booking accepted successfully',
      data: updatedBooking,
    };
  }

  @Put('reject/:id')
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Reject booking', description: 'Reject a pending booking request (property owner only)' })
  @ApiParam({ name: 'id', description: 'Booking ID', type: Number })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Booking rejected successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - only property owners can reject bookings' })
  async rejectBooking(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
  ) {
    const booking = await this.bookingsService.findById(id);
    if (!booking) {
      throw new BadRequestException('Booking not found');
    }

    if (booking.owner_id !== user.id) {
      throw new BadRequestException('Unauthorized: Only property owners can reject bookings');
    }

    if (booking.status !== 'pending') {
      throw new BadRequestException(`Cannot reject booking with status: ${booking.status}`);
    }

    const updatedBooking = await this.bookingsService.rejectBooking(id, user.id);
    return {
      success: true,
      message: 'Booking rejected successfully',
      data: updatedBooking,
    };
  }

  @Put(':id/status')
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Update booking status', description: 'Update booking status (property owner only)' })
  @ApiParam({ name: 'id', description: 'Booking ID', type: Number })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Booking status updated successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - only property owners can update status' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateBookingStatusDto,
    @CurrentUser() user: any,
  ) {
    const { status, payment_status } = body;

    if (!status) {
      throw new BadRequestException('Status is required');
    }

    const booking = await this.bookingsService.findById(id);
    if (!booking) {
      throw new BadRequestException('Booking not found');
    }

    if (booking.owner_id !== user.id) {
      throw new BadRequestException('Unauthorized: Only property owners can update booking status');
    }

    const updatedBooking = await this.bookingsService.updateStatus(id, status, payment_status);
    return {
      success: true,
      message: 'Booking status updated successfully',
      data: updatedBooking,
    };
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Get booking by ID', description: 'Get detailed information about a specific booking' })
  @ApiParam({ name: 'id', description: 'Booking ID', type: Number })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Booking retrieved successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - not authorized to view this booking' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  async getById(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any) {
    const booking = await this.bookingsService.findById(id);
    if (!booking) {
      throw new BadRequestException('Booking not found');
    }

    if (booking.guest_id !== user.id && booking.owner_id !== user.id) {
      throw new BadRequestException('Unauthorized: You can only view your own bookings');
    }

    return {
      success: true,
      data: booking,
    };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Cancel booking', description: 'Cancel a booking (guest only)' })
  @ApiParam({ name: 'id', description: 'Booking ID', type: Number })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Booking cancelled successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - only guests can cancel their bookings' })
  async cancel(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any) {
    const booking = await this.bookingsService.findById(id);
    if (!booking) {
      throw new BadRequestException('Booking not found');
    }

    if (booking.guest_id !== user.id) {
      throw new BadRequestException('Unauthorized: You can only cancel your own bookings');
    }

    if (booking.status === 'cancelled') {
      throw new BadRequestException('Booking is already cancelled');
    }

    await this.bookingsService.updateStatus(id, 'cancelled');
    return {
      success: true,
      message: 'Booking cancelled successfully',
    };
  }

  @Post(':id/calculate-price')
  @ApiOperation({ summary: 'Calculate booking price', description: 'Calculate the total price for a potential booking' })
  @ApiParam({ name: 'id', description: 'Property ID', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Price calculated successfully',
  })
  async calculatePrice(
    @Param('id', ParseIntPipe) propertyId: number,
    @Body() body: CalculatePriceDto,
  ) {
    const { check_in, check_out, guests } = body;

    if (!check_in || !check_out || !guests) {
      throw new BadRequestException(
        'Check-in date, check-out date, and number of guests are required',
      );
    }

    const priceCalculation = await this.bookingsService.calculateTotalPrice(
      propertyId,
      check_in,
      check_out,
      guests,
    );

    return {
      success: true,
      data: priceCalculation,
    };
  }
}
