import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, IsDateString, Min } from 'class-validator';

export class CalculatePriceDto {
  @ApiProperty({
    description: 'Check-in date (ISO 8601 format)',
    example: '2024-06-01',
  })
  @IsDateString()
  check_in: string;

  @ApiProperty({
    description: 'Check-out date (ISO 8601 format)',
    example: '2024-06-05',
  })
  @IsDateString()
  check_out: string;

  @ApiProperty({
    description: 'Number of guests',
    example: 2,
    minimum: 1,
  })
  @IsNumber()
  @Min(1)
  guests: number;
}

