import { Controller, Post, Get, Body, Query, Logger, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UserDocument } from '../users/interfaces/user.interface';
import { Auth, CurrentUser } from './decorators';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    this.logger.log(`POST /auth/register: ${registerDto.email}`);
    return this.authService.register(registerDto);
  }

  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    this.logger.log(`POST /auth/login: ${loginDto.email}`);
    return this.authService.login(loginDto);
  }

  @Post('refresh')
  async refresh(@Body() refreshTokenDto: RefreshTokenDto) {
    this.logger.log('POST /auth/refresh');
    return this.authService.refresh(refreshTokenDto.refreshToken);
  }

  @Auth()
  @Post('logout')
  async logout(@CurrentUser('_id') userId: string) {
    this.logger.log(`POST /auth/logout: ${userId}`);
    return this.authService.logout(userId);
  }

  @Post('forgot-password')
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    this.logger.log(`POST /auth/forgot-password: ${forgotPasswordDto.email}`);
    return this.authService.forgotPassword(forgotPasswordDto.email);
  }

  @Post('reset-password')
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    this.logger.log('POST /auth/reset-password');
    return this.authService.resetPassword(resetPasswordDto.token, resetPasswordDto.password);
  }

  @Get('verify-email')
  async verifyEmail(@Query('token') token?: string) {
    this.logger.log('GET /auth/verify-email');
    if (!token) {
      throw new BadRequestException('Verification token is required');
    }
    return this.authService.verifyEmail(token);
  }

  @Auth()
  @Get('me')
  async getMe(@CurrentUser() user: UserDocument) {
    this.logger.log(`GET /auth/me: ${user._id}`);
    return this.authService.getMe(user);
  }
}
