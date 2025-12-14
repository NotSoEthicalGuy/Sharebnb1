import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, IsOptional, Min, Max } from 'class-validator';

export class CreateReviewDto {
  @ApiProperty({
    description: 'Property ID',
    example: 1,
  })
  @IsNumber()
  property_id: number;

  @ApiProperty({
    description: 'Booking ID',
    example: 1,
  })
  @IsNumber()
  booking_id: number;

  @ApiProperty({
    description: 'Rating (0-5)',
    example: 5,
    minimum: 0,
    maximum: 5,
  })
  @IsNumber()
  @Min(0)
  @Max(5)
  rating: number;

  @ApiProperty({
    description: 'Review text',
    example: 'Great place to stay!',
    required: false,
  })
  @IsOptional()
  @IsString()
  review_text?: string;
}

