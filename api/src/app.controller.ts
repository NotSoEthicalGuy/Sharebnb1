import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('health')
@Controller()
export class AppController {
  @Get('test')
  @ApiOperation({ summary: 'Health check', description: 'Check if the API is running' })
  @ApiResponse({
    status: 200,
    description: 'API is running',
    schema: {
      example: {
        success: true,
        message: 'ShareBnb API is running!',
        timestamp: '2024-01-01T00:00:00.000Z',
      },
    },
  })
  getTest() {
    return {
      success: true,
      message: 'ShareBnb API is running!',
      timestamp: new Date().toISOString(),
    };
  }
}

