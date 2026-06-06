import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../src/auth/auth.module';
import { UsersModule } from '../src/users/users.module';

const registerPayload = {
  firstName: 'Test',
  lastName: 'User',
  email: 'test@mail.com',
  password: 'Password123',
  phone: '+261340000001',
};

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let token: string;
  let refreshToken: string;
  let resetToken: string | undefined;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRoot(uri),
        AuthModule,
        UsersModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await mongod.stop();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(registerPayload)
        .expect(201);

      expect(res.body).toHaveProperty('token');
      expect(res.body).toHaveProperty('refreshToken');
      expect(res.body.user).toHaveProperty('email', registerPayload.email);
      token = res.body.token;
      refreshToken = res.body.refreshToken;
    });

    it('should reject duplicate email', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(registerPayload)
        .expect(409);
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login with valid credentials', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: registerPayload.email, password: registerPayload.password })
        .expect(201);

      expect(res.body).toHaveProperty('token');
      expect(res.body).toHaveProperty('refreshToken');
      token = res.body.token;
      refreshToken = res.body.refreshToken;
    });

    it('should reject invalid password', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: registerPayload.email, password: 'WrongPassword' })
        .expect(401);
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('should return new tokens', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(201);

      expect(res.body).toHaveProperty('token');
      expect(res.body).toHaveProperty('refreshToken');
    });

    it('should reject invalid refresh token', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({ refreshToken: 'invalid' })
        .expect(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return the authenticated user', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body).toHaveProperty('email', registerPayload.email);
      expect(res.body).not.toHaveProperty('password');
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer()).get('/api/auth/me').expect(401);
    });
  });

  describe('POST /api/auth/forgot-password', () => {
    it('should return generic message for unknown email', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/forgot-password')
        .send({ email: 'unknown@mail.com' })
        .expect(201);

      expect(res.body.message).toContain('If this email exists');
      expect(res.body.resetToken).toBeUndefined();
    });

    it('should return reset token for existing email', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/forgot-password')
        .send({ email: registerPayload.email })
        .expect(201);

      expect(res.body.message).toContain('If this email exists');
      expect(res.body.resetToken).toBeDefined();
      resetToken = res.body.resetToken;
    });
  });

  describe('POST /api/auth/reset-password', () => {
    it('should reset password with valid token', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/reset-password')
        .send({ token: resetToken, password: 'NewPassword123' })
        .expect(201);

      expect(res.body.message).toContain('Password reset successfully');
    });

    it('should reject invalid token', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/reset-password')
        .send({ token: 'invalid', password: 'NewPassword123' })
        .expect(400);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should logout the user', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .expect(201);

      expect(res.body.message).toContain('Logged out');
    });

    it('should reject without token', async () => {
      await request(app.getHttpServer()).post('/api/auth/logout').expect(401);
    });
  });

  describe('GET /api/auth/verify-email', () => {
    let verificationToken: string;

    beforeAll(async () => {
      // Extract verification token from user creation
      const registerRes = await request(app.getHttpServer()).post('/api/auth/register').send({
        firstName: 'Email',
        lastName: 'Verify',
        email: 'verify@mail.com',
        password: 'Password123',
        phone: '+261340000003',
      });

      // In a real scenario, we'd extract the token from the email sent
      // For testing, we'll use the raw user to get the hashed token
      const user = await app.get('UserModel').findOne({ email: 'verify@mail.com' });
      // Since we can't easily extract the original token from the hash,
      // we'll test with an invalid token first
      verificationToken = 'test-token';
    });

    it('should reject invalid verification token', async () => {
      await request(app.getHttpServer())
        .get('/api/auth/verify-email')
        .query({ token: 'invalid-token' })
        .expect(400);
    });

    it('should reject when no token provided', async () => {
      await request(app.getHttpServer()).get('/api/auth/verify-email').expect(400);
    });
  });
});
