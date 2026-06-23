import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../src/auth/auth.module';
import { RidesModule } from '../src/rides/rides.module';
import { UsersModule } from '../src/users/users.module';
import { RideRequestsModule } from '../src/ride-requests/ride-requests.module';

describe('RideRequests (e2e)', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let passengerToken: string;
  let driverToken: string;
  let requestId: string;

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
        RideRequestsModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    const passengerRes = await request(app.getHttpServer()).post('/api/auth/register').send({
      email: 'passenger@test.com',
      password: 'Test1234!',
      firstName: 'Marie',
      lastName: 'Rakoto',
      phone: '+261340000001',
    });
    passengerToken = passengerRes.body.token;

    const driverRes = await request(app.getHttpServer()).post('/api/auth/register').send({
      email: 'driver@test.com',
      password: 'Test1234!',
      firstName: 'Jean',
      lastName: 'Dupont',
      phone: '+261340000002',
    });
    driverToken = driverRes.body.token;

    const UserModel = moduleFixture.get('UserModel');
    await UserModel.updateMany({}, { $set: { emailVerified: true } });
  }, 30000);

  afterAll(async () => {
    await app.close();
    await mongod.stop();
  });

  // ─── CREATE ────────────────────────────────────────────

  describe('POST /api/ride-requests', () => {
    it('returns 401 without token', async () => {
      await request(app.getHttpServer())
        .post('/api/ride-requests')
        .send({
          departure: 'Gare routière',
          destination: 'Aéroport',
          pickupCoordinates: [47.5361, -18.8792],
        })
        .expect(401);
    });

    it('creates a pending ride request', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/ride-requests')
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({
          departure: 'Gare routière',
          destination: 'Aéroport',
          pickupCoordinates: [47.5361, -18.8792],
          seats: 1,
        })
        .expect(201);

      expect(res.body.status).toBe('pending');
      requestId = res.body._id;
    });

    it('rejects a second pending request from the same passenger', async () => {
      await request(app.getHttpServer())
        .post('/api/ride-requests')
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({
          departure: 'Autre départ',
          destination: 'Autre destination',
          pickupCoordinates: [47.54, -18.88],
        })
        .expect(409);
    });

    it('rejects when departure equals destination', async () => {
      await request(app.getHttpServer())
        .post('/api/ride-requests')
        .set('Authorization', `Bearer ${driverToken}`)
        .send({
          departure: 'Même endroit',
          destination: 'Même endroit',
          pickupCoordinates: [47.5361, -18.8792],
        })
        .expect(400);
    });
  });

  // ─── GET STATUS ────────────────────────────────────────

  describe('GET /api/ride-requests/:id', () => {
    it('returns the request status for its owner', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/ride-requests/${requestId}`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .expect(200);

      expect(res.body.status).toBe('pending');
    });

    it('returns 403 for a different user', async () => {
      await request(app.getHttpServer())
        .get(`/api/ride-requests/${requestId}`)
        .set('Authorization', `Bearer ${driverToken}`)
        .expect(403);
    });

    it('returns 404 for unknown id', async () => {
      await request(app.getHttpServer())
        .get('/api/ride-requests/000000000000000000000000')
        .set('Authorization', `Bearer ${passengerToken}`)
        .expect(404);
    });
  });

  // ─── NEARBY ────────────────────────────────────────────

  describe('GET /api/ride-requests/nearby', () => {
    it('returns nearby pending requests', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/ride-requests/nearby')
        .set('Authorization', `Bearer ${driverToken}`)
        .query({ lat: -18.8792, lng: 47.5361, radius: 10 })
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });
  });

  // ─── PROPOSE ───────────────────────────────────────────

  describe('PATCH /api/ride-requests/:id/propose', () => {
    it('driver proposes price and seats, status becomes proposed', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/ride-requests/${requestId}/propose`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ price: 5000, seats: 1 })
        .expect(200);

      expect(res.body.status).toBe('proposed');
      expect(res.body.proposedPrice).toBe(5000);
      expect(res.body.proposedSeats).toBe(1);
    });

    it('returns 409 when request is no longer pending', async () => {
      await request(app.getHttpServer())
        .patch(`/api/ride-requests/${requestId}/propose`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ price: 3000, seats: 1 })
        .expect(409);
    });

    it('returns 400 when price or seats is missing', async () => {
      await request(app.getHttpServer())
        .patch(`/api/ride-requests/${requestId}/propose`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ price: 5000 })
        .expect(400);
    });
  });

  // ─── REJECT ────────────────────────────────────────────

  describe('PATCH /api/ride-requests/:id/reject', () => {
    it('passenger rejects proposal, status resets to pending', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/ride-requests/${requestId}/reject`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .expect(200);

      expect(res.body.status).toBe('pending');
    });

    it('returns 404 when no proposal to reject', async () => {
      await request(app.getHttpServer())
        .patch(`/api/ride-requests/${requestId}/reject`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .expect(404);
    });
  });

  // ─── CONFIRM ───────────────────────────────────────────

  describe('PATCH /api/ride-requests/:id/confirm', () => {
    beforeAll(async () => {
      // Re-propose so passenger can confirm
      await request(app.getHttpServer())
        .patch(`/api/ride-requests/${requestId}/propose`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ price: 5000, seats: 1 });
    });

    it('passenger confirms, creates Ride + Booking', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/ride-requests/${requestId}/confirm`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .expect(200);

      expect(res.body.status).toBe('accepted');
      expect(res.body.ride).toBeDefined();
    });

    it('returns 404 when no proposal to confirm', async () => {
      await request(app.getHttpServer())
        .patch(`/api/ride-requests/${requestId}/confirm`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .expect(404);
    });
  });

  // ─── CANCEL ────────────────────────────────────────────

  describe('DELETE /api/ride-requests/:id', () => {
    let cancelRequestId: string;

    beforeAll(async () => {
      const res = await request(app.getHttpServer())
        .post('/api/ride-requests')
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({
          departure: 'Centre ville',
          destination: 'Université',
          pickupCoordinates: [47.54, -18.88],
          seats: 1,
        });
      cancelRequestId = res.body._id;
    });

    it('cancels a pending request', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/api/ride-requests/${cancelRequestId}`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .expect(200);

      expect(res.body.message).toBe('Ride request cancelled');
    });

    it('returns 404 when trying to cancel an already-cancelled request', async () => {
      await request(app.getHttpServer())
        .delete(`/api/ride-requests/${cancelRequestId}`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .expect(404);
    });
  });
});
