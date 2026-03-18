import { Controller, Post, Get, Body, Logger } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { Auth, CurrentUser } from './decorators';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    this.logger.log(`Inscription: ${registerDto.email}`);
    return this.authService.register(registerDto);
  }

  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    this.logger.log(`Tentative de connexion: ${loginDto.email}`);
    return this.authService.login(loginDto);
  }

  @Post('refresh')
  async refresh(@Body() refreshTokenDto: RefreshTokenDto) {
    this.logger.log('Tentative de refresh token');
    return this.authService.refresh(refreshTokenDto.refreshToken);
  }

  @Auth()
  @Post('logout')
  async logout(@CurrentUser('_id') userId: string) {
    this.logger.log(`Déconnexion: ${userId}`);
    return this.authService.logout(userId);
  }

  @Post('forgot-password')
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    this.logger.log(`Demande de reset: ${forgotPasswordDto.email}`);
    return this.authService.forgotPassword(forgotPasswordDto.email);
  }

  @Post('reset-password')
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    this.logger.log('Tentative de reset password');
    return this.authService.resetPassword(resetPasswordDto.token, resetPasswordDto.password);
  }

  @Auth()
  @Get('me')
  async getMe(@CurrentUser() user: any) {
    this.logger.log(`Récupération profil: userId=${user._id}`);
    return this.authService.getMe(user);
  }
}
