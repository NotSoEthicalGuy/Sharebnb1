import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class UpdateProfileDto {
  @ApiProperty({
    description: 'User full name',
    example: 'John Doe',
    required: false,
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({
    description: 'User phone number',
    example: '+1234567890',
    required: false,
  })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({
    description: 'User biography',
    example: 'I love traveling and exploring new places',
    required: false,
  })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiProperty({
    description: 'Whether the user is a host',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_host?: boolean;

  @ApiProperty({
    description: 'Whether the user is verified',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  is_verified?: boolean;
}

