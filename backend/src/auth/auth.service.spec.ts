import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { EmailService } from '../email/email.service';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { UserDocument } from '../users/interfaces/user.interface';

jest.mock('bcryptjs', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

jest.mock('crypto', () => ({
  ...jest.requireActual('crypto'),
  randomBytes: jest.fn(),
}));

jest.mock('../email/email.service', () => ({
  EmailService: jest.fn().mockImplementation(() => ({
    sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
    sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
  })),
}));

type MockUser = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  isDriver?: boolean;
  rating?: number;
  ratingCount?: number;
  createdAt: Date;
  emailVerified?: boolean;
  refreshToken?: string | null;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  save: jest.Mock;
};

describe('AuthService', () => {
  let service: AuthService;
  let userModel: {
    findOne: jest.Mock;
    create: jest.Mock;
    findByIdAndUpdate: jest.Mock;
    find: jest.Mock;
  };
  let jwtService: { sign: jest.Mock };

  const now = new Date();

  const mockUser: MockUser = {
    _id: 'user1',
    firstName: 'Test',
    lastName: 'User',
    email: 'test@mail.com',
    phone: '+261340000001',
    password: 'hashed_pw',
    isDriver: false,
    rating: 4.5,
    ratingCount: 10,
    createdAt: now,
    emailVerified: true,
    refreshToken: 'hashed_refresh',
    resetPasswordToken: 'hashed_reset',
    resetPasswordExpires: new Date(Date.now() + 1000),
    save: jest.fn().mockResolvedValue(true),
  };

  beforeEach(async () => {
    (crypto.randomBytes as jest.Mock).mockReturnValue(
      Buffer.from('token_bytes') as unknown as ReturnType<typeof crypto.randomBytes>,
    );
    userModel = {
      findOne: jest.fn(),
      create: jest.fn(),
      findByIdAndUpdate: jest.fn(),
      find: jest.fn(),
    };

    jwtService = {
      sign: jest.fn().mockReturnValue('jwt_token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getModelToken('User'), useValue: userModel },
        { provide: JwtService, useValue: jwtService },
        { provide: EmailService, useValue: { sendVerificationEmail: jest.fn() } },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should throw ConflictException if email already exists', async () => {
      userModel.findOne.mockResolvedValue(mockUser);

      await expect(
        service.register({
          firstName: 'Test',
          lastName: 'User',
          email: 'test@mail.com',
          password: 'Password123',
          phone: '+261340000001',
          isDriver: false,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should create user and return tokens', async () => {
      userModel.findOne.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_pw');
      userModel.create.mockResolvedValue(mockUser);
      userModel.findByIdAndUpdate.mockResolvedValue(true);

      const result = await service.register({
        firstName: 'Test',
        lastName: 'User',
        email: 'test@mail.com',
        password: 'Password123',
        phone: '+261340000001',
        isDriver: false,
      });

      expect(userModel.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'test@mail.com',
          password: 'hashed_pw',
        }),
      );
      expect(jwtService.sign).toHaveBeenCalled();
      expect(userModel.findByIdAndUpdate).toHaveBeenCalled();
      expect(result.token).toBe('jwt_token');
      expect(result.refreshToken).toBeDefined();
      expect(result.user.email).toBe('test@mail.com');
    });
  });

  describe('login', () => {
    it('should throw UnauthorizedException if user not found', async () => {
      userModel.findOne.mockResolvedValue(null);

      await expect(
        service.login({ email: 'nope@mail.com', password: 'Password123' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if password is invalid', async () => {
      userModel.findOne.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login({ email: 'test@mail.com', password: 'bad' })).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if email not verified', async () => {
      userModel.findOne.mockResolvedValue({ ...mockUser, emailVerified: false });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(service.login({ email: 'test@mail.com', password: 'Password123' })).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should return tokens on success', async () => {
      userModel.findOne.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      userModel.findByIdAndUpdate.mockResolvedValue(true);

      const result = await service.login({
        email: 'test@mail.com',
        password: 'Password123',
      });

      expect(jwtService.sign).toHaveBeenCalled();
      expect(userModel.findByIdAndUpdate).toHaveBeenCalled();
      expect(result.token).toBe('jwt_token');
    });
  });

  describe('refresh', () => {
    it('should return new tokens when refresh token is valid', async () => {
      userModel.find.mockResolvedValue([mockUser]);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      userModel.findByIdAndUpdate.mockResolvedValue(true);

      const result = await service.refresh('valid_refresh');

      expect(result.token).toBe('jwt_token');
      expect(result.refreshToken).toBeDefined();
      expect(userModel.findByIdAndUpdate).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when refresh token is invalid', async () => {
      userModel.find.mockResolvedValue([mockUser]);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.refresh('invalid')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should clear refresh token', async () => {
      userModel.findByIdAndUpdate.mockResolvedValue(true);

      const result = await service.logout('user1');

      expect(userModel.findByIdAndUpdate).toHaveBeenCalledWith('user1', {
        refreshToken: null,
      });
      expect(result.message).toBe('Logged out successfully');
    });
  });

  describe('forgotPassword', () => {
    it('should return generic message when user not found', async () => {
      userModel.findOne.mockResolvedValue(null);

      const result = await service.forgotPassword('unknown@mail.com');

      expect(result.message).toContain('If this email exists');
      expect(result.resetToken).toBeUndefined();
    });

    it('should generate reset token when user exists', async () => {
      userModel.findOne.mockResolvedValue(mockUser);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_reset');

      const result = await service.forgotPassword('test@mail.com');

      expect(mockUser.save).toHaveBeenCalled();
      expect(result.message).toContain('If this email exists');
      expect(result.resetToken).toBeDefined();
    });
  });

  describe('resetPassword', () => {
    it('should reset password when token is valid', async () => {
      const userToReset = {
        ...mockUser,
        save: jest.fn().mockResolvedValue(true),
      };
      userModel.find.mockResolvedValue([userToReset]);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (bcrypt.hash as jest.Mock).mockResolvedValue('new_hashed');

      const result = await service.resetPassword('reset_token', 'NewPassword123');

      expect(userToReset.save).toHaveBeenCalled();
      expect(result.message).toBe('Password reset successfully');
    });

    it('should throw BadRequestException when token is invalid', async () => {
      userModel.find.mockResolvedValue([mockUser]);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.resetPassword('bad', 'NewPassword123')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('verifyEmail', () => {
    it('should verify email when token is valid', async () => {
      const userToVerify = {
        ...mockUser,
        emailVerificationToken: 'hashed_verification_token',
        emailVerificationExpires: new Date(Date.now() + 86400000),
        emailVerified: false,
        save: jest.fn().mockResolvedValue(true),
      };
      userModel.find.mockResolvedValue([userToVerify]);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.verifyEmail('verification_token');

      expect(userToVerify.save).toHaveBeenCalled();
      expect(result.message).toBe('Email verified successfully');
    });

    it('should throw BadRequestException when token is invalid', async () => {
      userModel.find.mockResolvedValue([mockUser]);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.verifyEmail('invalid_token')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException when token is expired', async () => {
      userModel.find.mockResolvedValue([]);

      await expect(service.verifyEmail('expired_token')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('getMe', () => {
    it('should return sanitized user', async () => {
      const result = await service.getMe(mockUser as unknown as UserDocument);

      expect(result).toHaveProperty('email', 'test@mail.com');
      expect(result).toHaveProperty('firstName', 'Test');
      expect(result).not.toHaveProperty('password');
    });
  });
});
