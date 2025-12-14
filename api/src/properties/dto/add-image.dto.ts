import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsNumber } from 'class-validator';

export class AddImageDto {
  @ApiProperty({
    description: 'URL of the property image',
    example: 'https://example.com/image.jpg',
  })
  @IsString()
  image_url: string;

  @ApiProperty({
    description: 'Image caption',
    example: 'Living room view',
    required: false,
  })
  @IsOptional()
  @IsString()
  caption?: string;

  @ApiProperty({
    description: 'Whether this is the primary image',
    example: false,
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;

  @ApiProperty({
    description: 'Display order for sorting images',
    example: 0,
    required: false,
    default: 0,
  })
  @IsOptional()
  @IsNumber()
  display_order?: number;
}

