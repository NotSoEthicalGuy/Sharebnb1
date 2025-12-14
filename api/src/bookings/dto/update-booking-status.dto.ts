import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsIn } from 'class-validator';

export class UpdateBookingStatusDto {
  @ApiProperty({
    description: 'Booking status',
    example: 'confirmed',
    enum: ['pending', 'confirmed', 'cancelled', 'completed'],
  })
  @IsString()
  @IsIn(['pending', 'confirmed', 'cancelled', 'completed'])
  status: string;

  @ApiProperty({
    description: 'Payment status',
    example: 'paid',
    enum: ['pending', 'paid', 'refunded', 'failed'],
    required: false,
  })
  @IsOptional()
  @IsString()
  @IsIn(['pending', 'paid', 'refunded', 'failed'])
  payment_status?: string;
}

