import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../src/auth/auth.module';
import { UsersModule } from '../src/users/users.module';
import { ReportsModule } from '../src/reports/reports.module';
import { RidesModule } from '../src/rides/rides.module';

describe('Reports (e2e)', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let reporterToken: string;
  let reportedToken: string;
  let reportedId: string;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRoot(uri),
        AuthModule,
        UsersModule,
        RidesModule,
        ReportsModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    // Create reporter user
    const reporterRes = await request(app.getHttpServer()).post('/api/auth/register').send({
      email: 'reporter@test.com',
      password: 'Test1234!',
      firstName: 'Reporter',
      lastName: 'User',
      phone: '+261340000001',
    });
    reporterToken = reporterRes.body.token;

    // Create reported user
    const reportedRes = await request(app.getHttpServer()).post('/api/auth/register').send({
      email: 'reported@test.com',
      password: 'Test1234!',
      firstName: 'Reported',
      lastName: 'User',
      phone: '+261340000002',
    });
    reportedToken = reportedRes.body.token;
    reportedId = reportedRes.body.user._id;

    // Force email verification for both users
    const userModel = app.get('UserModel');
    await userModel.updateMany(
      { email: { $in: ['reporter@test.com', 'reported@test.com'] } },
      { emailVerified: true },
    );

    // Login to get fresh tokens after email verification
    const reporterLoginRes = await request(app.getHttpServer()).post('/api/auth/login').send({
      email: 'reporter@test.com',
      password: 'Test1234!',
    });
    reporterToken = reporterLoginRes.body.token;

    const reportedLoginRes = await request(app.getHttpServer()).post('/api/auth/login').send({
      email: 'reported@test.com',
      password: 'Test1234!',
    });
    reportedToken = reportedLoginRes.body.token;

    // Create a ride by reported user (driver)
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const rideRes = await request(app.getHttpServer())
      .post('/api/rides')
      .set('Authorization', `Bearer ${reportedToken}`)
      .send({
        departure: 'Paris',
        destination: 'Lyon',
        date: futureDate,
        time: '10:00',
        availableSeats: 3,
        price: 25,
      })
      .expect(201);

    // Reporter books the ride (shared ride)
    await request(app.getHttpServer())
      .post(`/api/rides/${rideRes.body._id}/book`)
      .set('Authorization', `Bearer ${reporterToken}`)
      .send({ seats: 1 })
      .expect(201);
  });

  afterAll(async () => {
    await app.close();
    await mongod.stop();
  });

  describe('POST /api/users/:id/report', () => {
    it('should report a user successfully', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/users/${reportedId}/report`)
        .set('Authorization', `Bearer ${reporterToken}`)
        .send({ reason: 'no_show', description: 'Did not show up' })
        .expect(201);

      expect(res.body).toHaveProperty('_id');
      expect(res.body.reason).toBe('no_show');
    });

    it('should reject self-report', async () => {
      // Get fresh token with email verified
      const loginRes = await request(app.getHttpServer()).post('/api/auth/login').send({
        email: 'reporter@test.com',
        password: 'Test1234!',
      });
      const freshToken = loginRes.body.token;
      const freshId = loginRes.body.user._id;

      await request(app.getHttpServer())
        .post(`/api/users/${freshId}/report`)
        .set('Authorization', `Bearer ${freshToken}`)
        .send({ reason: 'fraud' })
        .expect(400);
    });

    it('should reject duplicate report', async () => {
      await request(app.getHttpServer())
        .post(`/api/users/${reportedId}/report`)
        .set('Authorization', `Bearer ${reporterToken}`)
        .send({ reason: 'fraud' })
        .expect(409);
    });

    it('should reject without authentication', async () => {
      await request(app.getHttpServer())
        .post(`/api/users/${reportedId}/report`)
        .send({ reason: 'fraud' })
        .expect(401);
    });

    it('should reject invalid reason', async () => {
      await request(app.getHttpServer())
        .post(`/api/users/${reportedId}/report`)
        .set('Authorization', `Bearer ${reporterToken}`)
        .send({ reason: 'invalid_reason' })
        .expect(400);
    });
  });

  describe('POST /api/users/:id/block', () => {
    it('should block a user successfully', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/users/${reportedId}/block`)
        .set('Authorization', `Bearer ${reporterToken}`)
        .expect(201);

      expect(res.body.message).toBeDefined();
    });

    it('should reject self-block', async () => {
      const loginRes = await request(app.getHttpServer()).post('/api/auth/login').send({
        email: 'reporter@test.com',
        password: 'Test1234!',
      });
      const freshToken = loginRes.body.token;
      const freshId = loginRes.body.user._id;

      await request(app.getHttpServer())
        .post(`/api/users/${freshId}/block`)
        .set('Authorization', `Bearer ${freshToken}`)
        .expect(400);
    });

    it('should reject duplicate block', async () => {
      await request(app.getHttpServer())
        .post(`/api/users/${reportedId}/block`)
        .set('Authorization', `Bearer ${reporterToken}`)
        .expect(409);
    });

    it('should reject without authentication', async () => {
      await request(app.getHttpServer())
        .post(`/api/users/${reportedId}/block`)
        .expect(401);
    });
  });

  describe('GET /api/users/me/blocked', () => {
    it('should return list of blocked users', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/users/me/blocked')
        .set('Authorization', `Bearer ${reporterToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(1);
    });

    it('should reject without authentication', async () => {
      await request(app.getHttpServer()).get('/api/users/me/blocked').expect(401);

    });
  });

  describe('DELETE /api/users/:id/block', () => {
    it('should unblock a user successfully', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/api/users/${reportedId}/block`)
        .set('Authorization', `Bearer ${reporterToken}`)
        .expect(200);

      expect(res.body.message).toBeDefined();
    });

    it('should reject without authentication', async () => {
      await request(app.getHttpServer())
        .delete(`/api/users/${reportedId}/block`)
        .expect(401);
    });
  });
});
