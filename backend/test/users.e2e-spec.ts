import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../src/auth/auth.module';
import { RidesModule } from '../src/rides/rides.module';
import { UsersModule } from '../src/users/users.module';

describe('Users (e2e)', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let driverToken: string;
  let passengerToken: string;
  let driverId: string;
  let passengerId: string;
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

    // Register driver
    const driverRes = await request(app.getHttpServer()).post('/api/auth/register').send({
      firstName: 'Driver',
      lastName: 'Test',
      email: 'driver@test.com',
      password: 'Password123',
      phone: '+261340000001',
    });
    driverToken = driverRes.body.token;
    driverId = driverRes.body.user._id;

    // Register passenger
    const passengerRes = await request(app.getHttpServer()).post('/api/auth/register').send({
      firstName: 'Passenger',
      lastName: 'Test',
      email: 'passenger@test.com',
      password: 'Password123',
      phone: '+261340000002',
    });
    passengerToken = passengerRes.body.token;
    passengerId = passengerRes.body.user._id;

    // Create a ride as driver
    const rideRes = await request(app.getHttpServer())
      .post('/api/rides')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        departure: 'Antananarivo',
        destination: 'Antsirabe',
        date: new Date(Date.now() + 86400000).toISOString(),
        time: '08:00',
        availableSeats: 3,
        price: 15000,
      });
    rideId = rideRes.body._id;

    // Book the ride as passenger
    await request(app.getHttpServer())
      .post(`/api/rides/${rideId}/book`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ seats: 1 });
  });

  afterAll(async () => {
    await app.close();
    await mongod.stop();
  });

  describe('GET /api/users/:id', () => {
    it('should return public profile', async () => {
      const res = await request(app.getHttpServer()).get(`/api/users/${driverId}`).expect(200);

      expect(res.body).toHaveProperty('firstName', 'Driver');
      expect(res.body).toHaveProperty('lastName', 'Test');
      expect(res.body).toHaveProperty('rating');
      expect(res.body).not.toHaveProperty('password');
      expect(res.body).not.toHaveProperty('email');
    });

    it('should return 404 for non-existent user', async () => {
      await request(app.getHttpServer()).get('/api/users/000000000000000000000000').expect(404);
    });
  });

  describe('PUT /api/users/:id', () => {
    it('should update own profile', async () => {
      const res = await request(app.getHttpServer())
        .put(`/api/users/${driverId}`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ bio: 'I am a driver' })
        .expect(200);

      expect(res.body).toHaveProperty('bio', 'I am a driver');
    });

    it('should reject updating another user profile', async () => {
      await request(app.getHttpServer())
        .put(`/api/users/${driverId}`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({ bio: 'Hacked' })
        .expect(403);
    });

    it('should reject without auth', async () => {
      await request(app.getHttpServer())
        .put(`/api/users/${driverId}`)
        .send({ bio: 'No auth' })
        .expect(401);
    });
  });

  describe('GET /api/users/:id/rides', () => {
    it('should return rides as driver', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/users/${driverId}/rides`)
        .expect(200);

      expect(res.body).toHaveProperty('ridesAsDriver');
      expect(res.body.ridesAsDriver).toHaveLength(1);
      expect(res.body.ridesAsDriver[0]).toHaveProperty('departure', 'Antananarivo');
    });

    it('should return rides as passenger', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/users/${passengerId}/rides`)
        .expect(200);

      expect(res.body).toHaveProperty('ridesAsPassenger');
      expect(res.body.ridesAsPassenger).toHaveLength(1);
    });
  });

  describe('GET /api/users/:id/bookings', () => {
    it('should return bookings as passenger', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/users/${passengerId}/bookings`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('asPassenger');
      expect(res.body.asPassenger).toHaveLength(1);
      expect(res.body.asPassenger[0]).toHaveProperty('seats', 1);
      expect(res.body.asPassenger[0]).toHaveProperty('ride');
    });

    it('should return booking requests as driver', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/users/${driverId}/bookings`)
        .set('Authorization', `Bearer ${driverToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('asDriver');
      expect(res.body.asDriver).toHaveLength(1);
      expect(res.body.asDriver[0]).toHaveProperty('user');
      expect(res.body.asDriver[0].user).toHaveProperty('firstName', 'Passenger');
    });

    it('should reject without auth', async () => {
      await request(app.getHttpServer()).get(`/api/users/${passengerId}/bookings`).expect(401);
    });
  });

  describe('POST /api/users/:id/rate', () => {
    it('should rate a user', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/users/${driverId}/rate`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({ rating: 5, comment: 'Great driver' })
        .expect(201);

      expect(res.body).toHaveProperty('rating', 5);
      expect(res.body).toHaveProperty('ratingCount', 1);
    });

    it('should reject self-rating', async () => {
      await request(app.getHttpServer())
        .post(`/api/users/${driverId}/rate`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ rating: 5 })
        .expect(403);
    });
  });

  describe('POST /api/users/:id/photo', () => {
    it('should reject without authentication', async () => {
      await request(app.getHttpServer())
        .post(`/api/users/${driverId}/photo`)
        .attach('photo', Buffer.from('fake-image'), {
          filename: 'photo.jpg',
          contentType: 'image/jpeg',
        })
        .expect(401);
    });

    it('should reject invalid file type', async () => {
      await request(app.getHttpServer())
        .post(`/api/users/${driverId}/photo`)
        .set('Authorization', `Bearer ${driverToken}`)
        .attach('photo', Buffer.from('fake-image'), {
          filename: 'photo.gif',
          contentType: 'image/gif',
        })
        .expect(400);
    });
  });
});
