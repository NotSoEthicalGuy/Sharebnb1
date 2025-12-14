import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, IsArray, Min, IsDecimal } from 'class-validator';

export class CreatePropertyDto {
  @ApiProperty({
    description: 'Property title',
    example: 'Beautiful Beachfront Villa',
  })
  @IsString()
  title: string;

  @ApiProperty({
    description: 'Property description',
    example: 'A stunning beachfront villa with ocean views',
  })
  @IsString()
  description: string;

  @ApiProperty({
    description: 'Property address',
    example: '123 Ocean Drive',
  })
  @IsString()
  address: string;

  @ApiProperty({
    description: 'City name',
    example: 'Miami',
  })
  @IsString()
  city: string;

  @ApiProperty({
    description: 'State or province',
    example: 'Florida',
    required: false,
  })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiProperty({
    description: 'Country name',
    example: 'United States',
  })
  @IsString()
  country: string;

  @ApiProperty({
    description: 'ZIP or postal code',
    example: '33139',
    required: false,
  })
  @IsOptional()
  @IsString()
  zip_code?: string;

  @ApiProperty({
    description: 'Latitude coordinate',
    example: 25.7617,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiProperty({
    description: 'Longitude coordinate',
    example: -80.1918,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  longitude?: number;

  @ApiProperty({
    description: 'Price per night in USD',
    example: 150.00,
  })
  @IsNumber()
  @Min(0)
  price_per_night: number;

  @ApiProperty({
    description: 'Maximum number of guests',
    example: 4,
  })
  @IsNumber()
  @Min(1)
  max_guests: number;

  @ApiProperty({
    description: 'Number of bedrooms',
    example: 2,
  })
  @IsNumber()
  @Min(1)
  bedrooms: number;

  @ApiProperty({
    description: 'Number of bathrooms',
    example: 2.5,
  })
  @IsNumber()
  @Min(1)
  bathrooms: number;

  @ApiProperty({
    description: 'Type of property',
    example: 'apartment',
    enum: ['apartment', 'house', 'villa', 'condo', 'studio', 'loft'],
  })
  @IsString()
  property_type: string;

  @ApiProperty({
    description: 'List of amenities',
    example: ['wifi', 'pool', 'parking', 'kitchen'],
    type: [String],
    required: false,
  })
  @IsOptional()
  @IsArray()
  amenities?: string[];

  @ApiProperty({
    description: 'House rules',
    example: 'No smoking, No pets',
    required: false,
  })
  @IsOptional()
  @IsString()
  house_rules?: string;

  @ApiProperty({
    description: 'Cancellation policy',
    example: 'moderate',
    enum: ['flexible', 'moderate', 'strict'],
    required: false,
    default: 'moderate',
  })
  @IsOptional()
  @IsString()
  cancellation_policy?: string;
}

