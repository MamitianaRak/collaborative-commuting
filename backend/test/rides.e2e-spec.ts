import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../src/auth/auth.module';
import { RidesModule } from '../src/rides/rides.module';
import { UsersModule } from '../src/users/users.module';

describe('Rides (e2e)', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let driverToken: string;
  let passengerToken: string;
  let rideId: string;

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
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    // Create driver
    const driverRes = await request(app.getHttpServer()).post('/api/auth/register').send({
      email: 'driver@test.com',
      password: 'Test1234!',
      firstName: 'Jean',
      lastName: 'Dupont',
      phone: '+261340000001',
    });
    driverToken = driverRes.body.token;

    // Create passenger
    const passengerRes = await request(app.getHttpServer()).post('/api/auth/register').send({
      email: 'passenger@test.com',
      password: 'Test1234!',
      firstName: 'Marie',
      lastName: 'Rakoto',
      phone: '+261340000002',
    });
    passengerToken = passengerRes.body.token;
  }, 30000);

  afterAll(async () => {
    await app.close();
    await mongod.stop();
  });

  // ─── CREATE RIDE ────────────────────────────────────

  describe('POST /api/rides', () => {
    it('should return 401 without token', async () => {
      await request(app.getHttpServer())
        .post('/api/rides')
        .send({
          departure: 'Tana',
          destination: 'Antsirabe',
          date: '2099-04-01',
          time: '08:00',
          availableSeats: 3,
          price: 15000,
        })
        .expect(401);
    });

    it('should create a ride with valid data', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/rides')
        .set('Authorization', `Bearer ${driverToken}`)
        .send({
          departure: 'Antananarivo',
          destination: 'Antsirabe',
          date: '2099-04-01',
          time: '08:00',
          availableSeats: 3,
          price: 15000,
          description: 'RDV gare routiere',
        })
        .expect(201);

      expect(res.body.departure).toBe('Antananarivo');
      expect(res.body.destination).toBe('Antsirabe');
      expect(res.body.availableSeats).toBe(3);
      expect(res.body.totalSeats).toBe(3);
      rideId = res.body._id;
    });

    it('should reject invalid data (missing required fields)', async () => {
      await request(app.getHttpServer())
        .post('/api/rides')
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ departure: 'Tana' })
        .expect(400);
    });
  });

  // ─── GET RIDES ──────────────────────────────────────

  describe('GET /api/rides', () => {
    it('should return paginated rides', async () => {
      const res = await request(app.getHttpServer()).get('/api/rides').expect(200);

      expect(res.body.data).toBeDefined();
      expect(res.body.meta).toBeDefined();
      expect(res.body.meta.total).toBeGreaterThanOrEqual(1);
    });
  });

  describe('GET /api/rides/:id', () => {
    it('should return ride details', async () => {
      const res = await request(app.getHttpServer()).get(`/api/rides/${rideId}`).expect(200);

      expect(res.body._id).toBe(rideId);
      expect(res.body.departure).toBe('Antananarivo');
    });

    it('should return 404 for unknown ride', async () => {
      await request(app.getHttpServer()).get('/api/rides/000000000000000000000000').expect(404);
    });
  });

  // ─── SEARCH ─────────────────────────────────────────

  describe('GET /api/rides/search', () => {
    it('should search by departure text', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/rides/search?departure=Antananarivo')
        .expect(200);

      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].departure).toContain('Antananarivo');
    });

    it('should return empty for non-matching search', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/rides/search?departure=Paris')
        .expect(200);

      expect(res.body.data.length).toBe(0);
    });
  });

  // ─── BOOK RIDE ──────────────────────────────────────

  describe('POST /api/rides/:id/book', () => {
    it('should return 401 without token', async () => {
      await request(app.getHttpServer())
        .post(`/api/rides/${rideId}/book`)
        .send({ seats: 1 })
        .expect(401);
    });

    it('should book a ride as passenger', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/rides/${rideId}/book`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({ seats: 1 })
        .expect(201);

      expect(res.body.seats).toBe(1);
      expect(res.body.status).toBe('confirmed');
    });

    it('should reject duplicate booking', async () => {
      await request(app.getHttpServer())
        .post(`/api/rides/${rideId}/book`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({ seats: 1 })
        .expect(409);
    });

    it('should prevent driver from booking own ride', async () => {
      await request(app.getHttpServer())
        .post(`/api/rides/${rideId}/book`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ seats: 1 })
        .expect(403);
    });
  });

  // ─── UPDATE RIDE ────────────────────────────────────

  describe('PUT /api/rides/:id', () => {
    it('should update ride as driver', async () => {
      const res = await request(app.getHttpServer())
        .put(`/api/rides/${rideId}`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ price: 20000 })
        .expect(200);

      expect(res.body.price).toBe(20000);
    });

    it('should reject update by non-driver', async () => {
      await request(app.getHttpServer())
        .put(`/api/rides/${rideId}`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({ price: 5000 })
        .expect(403);
    });
  });

  // ─── CANCEL BOOKING ─────────────────────────────────

  describe('DELETE /api/rides/:id/book', () => {
    it('should cancel booking as passenger', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/api/rides/${rideId}/book`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .expect(200);

      expect(res.body.message).toBe('Booking cancelled successfully');
    });
  });

  // ─── GET PASSENGERS ─────────────────────────────────

  describe('GET /api/rides/:id/passengers', () => {
    let rideWithPassengerId: string;

    beforeAll(async () => {
      // Create a fresh ride
      const rideRes = await request(app.getHttpServer())
        .post('/api/rides')
        .set('Authorization', `Bearer ${driverToken}`)
        .send({
          departure: 'Fianarantsoa',
          destination: 'Toliara',
          date: '2099-05-10',
          time: '07:00',
          availableSeats: 3,
          price: 25000,
        });
      rideWithPassengerId = rideRes.body._id;

      // Passenger books the ride
      await request(app.getHttpServer())
        .post(`/api/rides/${rideWithPassengerId}/book`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({ seats: 1 });
    });

    it('should return passengers list without authentication', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/rides/${rideWithPassengerId}/passengers`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should return passengers list for the driver', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/rides/${rideWithPassengerId}/passengers`)
        .set('Authorization', `Bearer ${driverToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
      expect(res.body[0].firstName).toBeDefined();
      expect(res.body[0].lastName).toBeDefined();
    });
  });

  // ─── DELETE RIDE ────────────────────────────────────

  describe('DELETE /api/rides/:id', () => {
    it('should soft-delete ride as driver', async () => {
      const res = await request(app.getHttpServer())
        .delete(`/api/rides/${rideId}`)
        .set('Authorization', `Bearer ${driverToken}`)
        .expect(200);

      expect(res.body.message).toBe('Ride cancelled successfully');
    });

    it('should reject deletion by non-driver', async () => {
      // Create another ride first
      const newRide = await request(app.getHttpServer())
        .post('/api/rides')
        .set('Authorization', `Bearer ${driverToken}`)
        .send({
          departure: 'Tana',
          destination: 'Majunga',
          date: '2026-04-15',
          time: '06:00',
          availableSeats: 4,
          price: 50000,
        });

      await request(app.getHttpServer())
        .delete(`/api/rides/${newRide.body._id}`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .expect(403);
    });
  });
});
