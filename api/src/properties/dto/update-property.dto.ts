import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, IsArray, Min } from 'class-validator';

export class UpdatePropertyDto {
  @ApiProperty({ description: 'Property title', required: false })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ description: 'Property description', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Property address', required: false })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({ description: 'City name', required: false })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiProperty({ description: 'State or province', required: false })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiProperty({ description: 'Country name', required: false })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiProperty({ description: 'ZIP or postal code', required: false })
  @IsOptional()
  @IsString()
  zip_code?: string;

  @ApiProperty({ description: 'Latitude coordinate', required: false })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiProperty({ description: 'Longitude coordinate', required: false })
  @IsOptional()
  @IsNumber()
  longitude?: number;

  @ApiProperty({ description: 'Price per night in USD', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  price_per_night?: number;

  @ApiProperty({ description: 'Maximum number of guests', required: false })
  @IsOptional()
  @IsNumber()
  @Min(1)
  max_guests?: number;

  @ApiProperty({ description: 'Number of bedrooms', required: false })
  @IsOptional()
  @IsNumber()
  @Min(1)
  bedrooms?: number;

  @ApiProperty({ description: 'Number of bathrooms', required: false })
  @IsOptional()
  @IsNumber()
  @Min(1)
  bathrooms?: number;

  @ApiProperty({ description: 'Type of property', required: false })
  @IsOptional()
  @IsString()
  property_type?: string;

  @ApiProperty({ description: 'List of amenities', type: [String], required: false })
  @IsOptional()
  @IsArray()
  amenities?: string[];

  @ApiProperty({ description: 'House rules', required: false })
  @IsOptional()
  @IsString()
  house_rules?: string;

  @ApiProperty({ description: 'Cancellation policy', required: false })
  @IsOptional()
  @IsString()
  cancellation_policy?: string;
}

