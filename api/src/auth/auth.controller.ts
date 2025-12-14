import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  UseGuards,
  Res,
  HttpCode,
  HttpStatus,
  BadRequestException,
  Inject,
  forwardRef,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiCookieAuth,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Response } from 'express';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { OptionalJwtAuthGuard, JwtAuthGuard } from './jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

@ApiTags('auth')
@Controller()
export class AuthController {
  constructor(
    @Inject(forwardRef(() => UsersService))
    private usersService: UsersService,
    private authService: AuthService,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new user', description: 'Create a new user account in the system' })
  @ApiBody({ type: RegisterDto })
  @ApiResponse({
    status: 201,
    description: 'User successfully registered',
    schema: {
      example: {
        success: true,
        message: 'User created successfully',
        data: {
          id: 1,
          name: 'John Doe',
          email: 'john.doe@example.com',
          phone: '+1234567890',
          bio: 'I love traveling',
          is_host: false,
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  async register(@Body() body: RegisterDto) {
    const { name, email, password, phone, bio, is_host } = body;

    if (!name || !email || !password) {
      throw new BadRequestException('Name, email, and password are required');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new BadRequestException('Invalid email format');
    }

    if (password.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters long');
    }

    const newUser = await this.usersService.create({
      name,
      email,
      password,
      phone,
      bio,
      is_host,
    });

    return {
      success: true,
      message: 'User created successfully',
      data: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        bio: newUser.bio,
        is_host: newUser.is_host,
      },
    };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'User login', description: 'Authenticate user and set JWT token in cookie' })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: 200,
    description: 'Login successful - JWT token set in cookie',
    schema: {
      example: {
        success: true,
        message: 'Login successful',
        data: {
          id: 1,
          name: 'John Doe',
          email: 'john.doe@example.com',
          phone: '+1234567890',
          bio: 'I love traveling',
          is_host: false,
          is_verified: false,
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid credentials' })
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { email, password } = body;

    if (!email || !password) {
      throw new BadRequestException('Email and password are required');
    }

    const userDoc = await this.usersService.findByEmail(email);
    if (!userDoc) {
      throw new BadRequestException('Invalid credentials');
    }

    const passOk = await this.authService.comparePassword(
      password,
      userDoc.password_hash,
    );

    if (!passOk) {
      throw new BadRequestException('Invalid credentials');
    }

    // Check if user is banned before allowing login
    if (userDoc.is_banned) {
      throw new BadRequestException(
        'Your account has been suspended. Contact support for more information.'
      );
    }

    const token = await this.authService.generateToken({
      email: userDoc.email,
      id: userDoc.id,
      name: userDoc.name,
      role: userDoc.role || 'user',
      is_banned: userDoc.is_banned || false,
      ban_reason: userDoc.ban_reason || null,
      banned_at: userDoc.banned_at || null,
    });

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    // Also return token in response for frontend storage
    return {
      success: true,
      message: 'Login successful',
      data: {
        id: userDoc.id,
        name: userDoc.name,
        email: userDoc.email,
        phone: userDoc.phone,
        bio: userDoc.bio,
        is_host: userDoc.is_host,
        is_verified: userDoc.is_verified,
        role: userDoc.role || 'user',
        is_banned: userDoc.is_banned || false,
        ban_reason: userDoc.ban_reason || null,
        banned_at: userDoc.banned_at || null,
      },
      token: token, // Include token for frontend storage
    };

    return {
      success: true,
      message: 'Login successful',
      data: {
        id: userDoc.id,
        name: userDoc.name,
        email: userDoc.email,
        phone: userDoc.phone,
        bio: userDoc.bio,
        avatar: userDoc.avatar || null,
        is_host: userDoc.is_host,
        is_verified: userDoc.is_verified,
        role: userDoc.role || 'user',
      },
    };
  }

  @Get('profile')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get current user profile', description: 'Get the profile of the currently authenticated user. Returns null if not authenticated.' })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved successfully',
    schema: {
      example: {
        success: true,
        data: {
          id: 1,
          name: 'John Doe',
          email: 'john.doe@example.com',
          phone: '+1234567890',
          bio: 'I love traveling',
          avatar: null,
          is_host: false,
          is_verified: false,
          created_at: '2024-01-01T00:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'User not authenticated',
    schema: {
      example: {
        success: false,
        data: null,
      },
    },
  })
  async getProfile(@CurrentUser() user: any) {
    if (!user) {
      return {
        success: false,
        data: null,
      };
    }

    const userDoc = await this.usersService.findById(user.id);
    if (!userDoc) {
      throw new BadRequestException('User not found');
    }

    return {
      success: true,
      data: {
        id: userDoc.id,
        name: userDoc.name,
        email: userDoc.email,
        phone: userDoc.phone,
        bio: userDoc.bio,
        avatar: userDoc.avatar || null,
        is_host: userDoc.is_host,
        is_verified: userDoc.is_verified,
        role: userDoc.role || 'user',
        created_at: userDoc.created_at,
      },
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'User logout', description: 'Clear the authentication cookie' })
  @ApiResponse({
    status: 200,
    description: 'Logout successful',
    schema: {
      example: {
        success: true,
        message: 'Logged out successfully',
      },
    },
  })
  logout(@Res({ passthrough: true }) res: Response) {
    res.cookie('token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
    });

    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  @Put('profile')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Update user profile', description: 'Update the profile of the authenticated user' })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiBody({ type: UpdateProfileDto })
  @ApiResponse({
    status: 200,
    description: 'Profile updated successfully',
    schema: {
      example: {
        success: true,
        message: 'Profile updated successfully',
        data: {
          id: 1,
          name: 'John Doe',
          email: 'john.doe@example.com',
          phone: '+1234567890',
          bio: 'Updated bio',
          is_host: true,
          is_verified: false,
          updated_at: '2024-01-01T00:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized - authentication required' })
  async updateProfile(
    @CurrentUser() user: any,
    @Body() body: UpdateProfileDto,
  ) {
    const updatedUser = await this.usersService.update(user.id, body);

    return {
      success: true,
      message: 'Profile updated successfully',
      data: updatedUser,
    };
  }

  @Post('profile/avatar')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('avatar', {
      storage: diskStorage({
        destination: './uploads/avatars',
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          cb(null, `avatar-${uniqueSuffix}${ext}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|gif)$/)) {
          return cb(new BadRequestException('Only image files are allowed!'), false);
        }
        cb(null, true);
      },
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
      },
    }),
  )
  @ApiOperation({ summary: 'Upload profile picture', description: 'Upload a profile picture for the authenticated user' })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: 'Profile picture uploaded successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized - authentication required' })
  @ApiResponse({ status: 400, description: 'Bad request - invalid file type or size' })
  async uploadAvatar(
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const avatarUrl = `/uploads/avatars/${file.filename}`;
    const updatedUser = await this.usersService.update(user.id, { avatar: avatarUrl });

    return {
      success: true,
      message: 'Profile picture uploaded successfully',
      data: updatedUser,
    };
  }

  @Put('profile/password')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Change password', description: 'Change the password for the authenticated user' })
  @ApiCookieAuth('token')
  @ApiBearerAuth('JWT-auth')
  @ApiBody({ type: ChangePasswordDto })
  @ApiResponse({
    status: 200,
    description: 'Password changed successfully',
    schema: {
      example: {
        success: true,
        message: 'Password changed successfully',
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized - authentication required' })
  @ApiResponse({ status: 400, description: 'Bad request - invalid old password' })
  async changePassword(
    @CurrentUser() user: any,
    @Body() body: ChangePasswordDto,
  ) {
    const { oldPassword, newPassword } = body;

    // Get user with password hash
    const userDoc = await this.usersService.findById(user.id);
    if (!userDoc) {
      throw new BadRequestException('User not found');
    }

    // Verify old password
    const isOldPasswordValid = await this.authService.comparePassword(
      oldPassword,
      userDoc.password_hash,
    );

    if (!isOldPasswordValid) {
      throw new BadRequestException('Invalid old password');
    }

    // Update password
    await this.usersService.updatePassword(user.id, newPassword);

    return {
      success: true,
      message: 'Password changed successfully',
    };
  }
}

