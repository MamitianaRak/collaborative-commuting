import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { UserDocument } from '../users/interfaces/user.interface';
import { AuthResponse, SanitizedUser } from './interfaces/auth.interface';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { EmailService } from '../email/email.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel('User') private readonly userModel: Model<UserDocument>,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
  ) {}

  private generateAccessToken(user: UserDocument): string {
    const payload = { sub: user._id, email: user.email };
    return this.jwtService.sign(payload, { expiresIn: '15m' });
  }

  private generateRefreshToken(): string {
    return crypto.randomBytes(64).toString('hex');
  }

  private async saveRefreshToken(userId: string, refreshToken: string): Promise<void> {
    const hashedToken = await bcrypt.hash(refreshToken, 10);
    await this.userModel.findByIdAndUpdate(userId, { refreshToken: hashedToken });
  }

  private sanitizeUser(user: UserDocument): SanitizedUser {
    return {
      _id: user._id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      bio: user.bio,
      photo: user.photo,
      isDriver: user.isDriver || false,
      rating: user.rating || 0,
      ratingCount: user.ratingCount || 0,
      emailVerified: user.emailVerified || false,
      createdAt: user.createdAt,
    };
  }

  async register(registerDto: RegisterDto): Promise<AuthResponse> {
    const { email, password, firstName, lastName, phone, isDriver } = registerDto;

    const existingUser = await this.userModel.findOne({ email });
    if (existingUser) {
      this.logger.warn(`Registration failed: email already used (${email})`);
      throw new ConflictException('A user with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await this.userModel.create({
      firstName,
      lastName,
      email,
      password: hashedPassword,
      phone,
      isDriver,
    });

    // Generate email verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const hashedVerificationToken = await bcrypt.hash(verificationToken, 10);
    user.emailVerificationToken = hashedVerificationToken;
    user.emailVerificationExpires = new Date(Date.now() + 86400000); // 24 hours
    await user.save();

    // Send verification email
    try {
      await this.emailService.sendVerificationEmail(email, verificationToken);
      this.logger.log(`Verification email sent to: ${email}`);
    } catch (error) {
      this.logger.error(`Failed to send verification email: ${error}`);
    }

    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken();
    await this.saveRefreshToken(user._id.toString(), refreshToken);

    this.logger.log(`User created: ${user._id} (${email})`);

    return {
      message: 'User created successfully. Please verify your email.',
      token: accessToken,
      refreshToken,
      user: this.sanitizeUser(user),
    };
  }

  async login(loginDto: LoginDto): Promise<AuthResponse> {
    const { email, password } = loginDto;

    const user = await this.userModel.findOne({ email });
    if (!user) {
      this.logger.warn(`Login failed: unknown email (${email})`);
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      this.logger.warn(`Login failed: invalid password (${email})`);
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.emailVerified) {
      this.logger.warn(`Login failed: email not verified (${email})`);
      throw new UnauthorizedException('Please verify your email before logging in');
    }

    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken();
    await this.saveRefreshToken(user._id.toString(), refreshToken);

    this.logger.log(`Login successful: ${user._id} (${email})`);

    return {
      token: accessToken,
      refreshToken,
      user: this.sanitizeUser(user),
    };
  }

  async refresh(refreshToken: string): Promise<{ token: string; refreshToken: string }> {
    const users = await this.userModel.find({ refreshToken: { $ne: null } });

    for (const user of users) {
      const isValid = await bcrypt.compare(refreshToken, user.refreshToken!);
      if (isValid) {
        const newAccessToken = this.generateAccessToken(user);
        const newRefreshToken = this.generateRefreshToken();
        await this.saveRefreshToken(user._id.toString(), newRefreshToken);

        this.logger.log(`Token refreshed: ${user._id}`);

        return {
          token: newAccessToken,
          refreshToken: newRefreshToken,
        };
      }
    }

    this.logger.warn('Invalid refresh token');
    throw new UnauthorizedException('Invalid refresh token');
  }

  async logout(userId: string): Promise<{ message: string }> {
    await this.userModel.findByIdAndUpdate(userId, { refreshToken: null });
    this.logger.log(`Logout: ${userId}`);
    return { message: 'Logged out successfully' };
  }

  async forgotPassword(email: string): Promise<{ message: string; resetToken?: string }> {
    const user = await this.userModel.findOne({ email });

    if (!user) {
      this.logger.warn(`Reset password: unknown email (${email})`);
      return { message: 'If this email exists, a reset link has been sent' };
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = await bcrypt.hash(resetToken, 10);

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 3600000);
    await user.save();

    this.logger.log(`Reset token generated for: ${user._id}`);

    return {
      message: 'If this email exists, a reset link has been sent',
      resetToken,
    };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const users = await this.userModel.find({
      resetPasswordToken: { $ne: null },
      resetPasswordExpires: { $gt: new Date() },
    });

    for (const user of users) {
      const isValid = await bcrypt.compare(token, user.resetPasswordToken!);
      if (isValid) {
        user.password = await bcrypt.hash(newPassword, 10);
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        user.refreshToken = undefined;
        await user.save();

        this.logger.log(`Password reset: ${user._id}`);

        return { message: 'Password reset successfully' };
      }
    }

    this.logger.warn('Reset password: invalid or expired token');
    throw new BadRequestException('Invalid or expired token');
  }

  async verifyEmail(token: string): Promise<{ message: string }> {
    const users = await this.userModel.find({
      emailVerificationToken: { $ne: null },
      emailVerificationExpires: { $gt: new Date() },
    });

    for (const user of users) {
      const isValid = await bcrypt.compare(token, user.emailVerificationToken!);
      if (isValid) {
        user.emailVerified = true;
        user.emailVerificationToken = undefined;
        user.emailVerificationExpires = undefined;
        await user.save();

        this.logger.log(`Email verified: ${user._id}`);
        return { message: 'Email verified successfully' };
      }
    }

    this.logger.warn('Verify email: invalid or expired token');
    throw new BadRequestException('Invalid or expired verification token');
  }

  async getMe(user: UserDocument): Promise<SanitizedUser> {
    return this.sanitizeUser(user);
  }
}
