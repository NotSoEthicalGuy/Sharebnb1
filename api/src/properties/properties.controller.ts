import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  BadRequestException,
  ParseIntPipe,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { Inject, forwardRef } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiCookieAuth,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { PropertiesService } from './properties.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BanGuard } from '../auth/ban.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ReviewsService } from '../reviews/reviews.service';
import { BookingsService } from '../bookings/bookings.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { AddImageDto } from './dto/add-image.dto';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';

@ApiTags('properties')
@Controller('properties')
export class PropertiesController {
  constructor(
    private propertiesService: PropertiesService,
    @Inject(forwardRef(() => ReviewsService))
    private reviewsService: ReviewsService,
    @Inject(forwardRef(() => BookingsService))
    private bookingsService: BookingsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all properties', description: 'Retrieve a list of properties with optional filters and pagination' })
  @ApiQuery({ name: 'city', required: false, description: 'Filter by city' })
  @ApiQuery({ name: 'country', required: false, description: 'Filter by country' })
  @ApiQuery({ name: 'minPrice', required: false, description: 'Minimum price per night' })
  @ApiQuery({ name: 'maxPrice', required: false, description: 'Maximum price per night' })
  @ApiQuery({ name: 'guests', required: false, description: 'Minimum number of guests' })
  @ApiQuery({ name: 'propertyType', required: false, description: 'Filter by property type' })
  @ApiQuery({ name: 'amenities', required: false, description: 'Comma-separated list of amenities' })
  @ApiQuery({ name: 'sortBy', required: false, enum: ['price_low', 'price_high', 'rating'], description: 'Sort order' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of results per page, (default: 20)' })
  @ApiQuery({ name: 'offset', required: false, description: 'Number of results to skip, (default: 0)' })
  @ApiResponse({
    status: 200,
    description: 'Properties retrieved successfully',
    schema: {
      example: {
        success: true,
        data: [],
        count: 0,
      },
    },
  })
  async getAll(@Query() query: any) {
    const {
      city,
      country,
      minPrice,
      maxPrice,
      guests,
      propertyType,
      amenities,
      sortBy,
      limit = 20,
      offset = 0,
    } = query;

    const searchParams = {
      city,
      country,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      guests: guests ? parseInt(guests) : undefined,
      propertyType,
      amenities: amenities ? amenities.split(',') : undefined,
      sortBy,
      limit: parseInt(limit),
      offset: parseInt(offset),
    };

    const properties = await this.propertiesService.search(searchParams);
    return {
      success: true,
      data: properties,
      count: properties.length,
    };
  }

  @Get('my-listings')
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Get my listings', description: 'Get all properties owned by the authenticated user' })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'User listings retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMyListings(@CurrentUser() user: any) {
    try {
      const properties = await this.propertiesService.findByOwner(user.id);
      return {
        success: true,
        data: properties,
        count: properties.length,
      };
    } catch (error) {
      console.error('Error fetching user listings:', error);
      throw error; // Let the global exception filter handle it
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get property by ID', description: 'Retrieve detailed information about a specific property including images, reviews, and statistics' })
  @ApiParam({ name: 'id', description: 'Property ID', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Property retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Property not found' })
  async getById(@Param('id', ParseIntPipe) id: number) {
    if (isNaN(id)) {
      throw new BadRequestException('Invalid property ID. Property ID must be a number.');
    }

    const property = await this.propertiesService.findById(id);
    if (!property) {
      throw new BadRequestException('Property not found');
    }

    const images = await this.propertiesService.getPropertyImages(id);
    const reviews = await this.reviewsService.findByProperty(id);
    const stats = await this.reviewsService.getPropertyStats(id);

    return {
      success: true,
      data: {
        ...property,
        images,
        reviews,
        stats,
      },
    };
  }

  @Post()
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Create new property', description: 'Create a new property listing (host only)' })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 201,
    description: 'Property created successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async create(@Body() body: CreatePropertyDto, @CurrentUser() user: any) {
    const requiredFields = [
      'title',
      'description',
      'address',
      'city',
      'country',
      'price_per_night',
      'property_type',
    ];
    for (const field of requiredFields) {
      if (!body[field]) {
        throw new BadRequestException(`${field} is required`);
      }
    }

    const property = await this.propertiesService.create(body, user.id);
    return {
      success: true,
      message: 'Property created successfully',
      data: property,
    };
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Update property', description: 'Update an existing property (owner only)' })
  @ApiParam({ name: 'id', description: 'Property ID', type: Number })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Property updated successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - not the property owner' })
  @ApiResponse({ status: 404, description: 'Property not found' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdatePropertyDto,
    @CurrentUser() user: any,
  ) {
    const updatedProperty = await this.propertiesService.update(id, body, user.id);
    return {
      success: true,
      message: 'Property updated successfully',
      data: updatedProperty,
    };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Delete property', description: 'Delete a property (owner only, soft delete)' })
  @ApiParam({ name: 'id', description: 'Property ID', type: Number })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Property deleted successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - not the property owner' })
  @ApiResponse({ status: 404, description: 'Property not found' })
  async delete(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: any) {
    await this.propertiesService.delete(id, user.id);
    return {
      success: true,
      message: 'Property deleted successfully',
    };
  }

  @Get(':id/availability')
  @ApiOperation({ summary: 'Get property availability', description: 'Get booked dates for a property' })
  @ApiParam({ name: 'id', description: 'Property ID', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Availability data retrieved successfully',
  })
  async getAvailability(@Param('id', ParseIntPipe) id: number) {
    const bookedDates = await this.bookingsService.getBookedDates(id);
    return {
      success: true,
      data: bookedDates,
    };
  }

  @Post(':id/images')
  @UseGuards(JwtAuthGuard, BanGuard)
  @UseInterceptors(
    FilesInterceptor('images', 10, {
      storage: diskStorage({
        destination: './uploads/properties',
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          cb(null, `property-${uniqueSuffix}${ext}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|webp)$/)) {
          return cb(new BadRequestException('Only image files are allowed!'), false);
        }
        cb(null, true);
      },
      limits: {
        fileSize: 10 * 1024 * 1024, // 10MB per file
      },
    }),
  )
  @ApiOperation({ summary: 'Upload property images', description: 'Upload one or more images for a property (owner only)' })
  @ApiParam({ name: 'id', description: 'Property ID', type: Number })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 201,
    description: 'Images uploaded successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - not the property owner' })
  @ApiResponse({ status: 400, description: 'Bad request - invalid file type or size' })
  async uploadImages(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUser() user: any,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files uploaded');
    }

    const uploadedImages = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const imageUrl = `/uploads/properties/${file.filename}`;
      const imageData = {
        property_id: id,
        image_url: imageUrl,
        is_primary: i === 0, // First image is primary
        display_order: i,
      };
      const image = await this.propertiesService.addPropertyImage(imageData, user.id);
      uploadedImages.push(image);
    }

    return {
      success: true,
      message: 'Images uploaded successfully',
      data: uploadedImages,
    };
  }

  @Post(':id/image')
  @UseGuards(JwtAuthGuard, BanGuard)
  @ApiOperation({ summary: 'Add property image (URL)', description: 'Add an image to a property using a URL (owner only)' })
  @ApiParam({ name: 'id', description: 'Property ID', type: Number })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 201,
    description: 'Image added successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - not the property owner' })
  async addImage(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AddImageDto,
    @CurrentUser() user: any,
  ) {
    const imageData = {
      ...body,
      property_id: id,
    };

    const image = await this.propertiesService.addPropertyImage(imageData, user.id);
    return {
      success: true,
      message: 'Image added successfully',
      data: image,
    };
  }
}

