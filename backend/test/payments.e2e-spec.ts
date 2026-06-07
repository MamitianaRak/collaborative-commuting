import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../src/auth/auth.module';
import { UsersModule } from '../src/users/users.module';
import { RidesModule } from '../src/rides/rides.module';
import { PaymentsModule } from '../src/payments/payments.module';

jest.mock('stripe', () => {
  return jest.fn().mockImplementation(() => ({
    checkout: {
      sessions: {
        create: jest.fn().mockResolvedValue({
          id: 'cs_test_session123',
          url: 'https://checkout.stripe.com/pay/cs_test_session123',
        }),
      },
    },
    paymentIntents: {
      create: jest.fn().mockResolvedValue({
        id: 'pi_test_123',
        client_secret: 'pi_test_123_secret',
      }),
    },
    webhooks: {
      constructEvent: jest.fn().mockImplementation((payload, signature) => {
        if (signature === 'test-signature') {
          throw new Error('Invalid signature');
        }
        return { type: 'payment_intent.succeeded', data: { object: {} } };
      }),
    },
  }));
});

describe('Payments (e2e)', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let passengerToken: string;
  let driverToken: string;
  let rideId: string;
  let bookingId: string;

  beforeAll(async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_fake_key_for_tests';

    // Setup MongoDB in-memory database
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRoot(uri),
        AuthModule,
        UsersModule,
        RidesModule,
        PaymentsModule,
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
      email: 'driver@payment.test.com',
      password: 'Test1234!',
      firstName: 'Driver',
      lastName: 'User',
      phone: '+261340000001',
    });
    driverToken = driverRes.body.token;

    // Create passenger
    const passengerRes = await request(app.getHttpServer()).post('/api/auth/register').send({
      email: 'passenger@payment.test.com',
      password: 'Test1234!',
      firstName: 'Passenger',
      lastName: 'User',
      phone: '+261340000002',
    });
    passengerToken = passengerRes.body.token;

    // Create a ride
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const dateStr = futureDate.toISOString().split('T')[0]; // YYYY-MM-DD

    const rideRes = await request(app.getHttpServer())
      .post('/api/rides')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        departure: 'Nantes',
        destination: 'Rennes',
        date: dateStr,
        time: '10:00',
        availableSeats: 3,
        price: 25,
        description: 'Test ride for payment',
      })
      .expect(201);

    rideId = rideRes.body._id;

    // Create a booking
    const bookingRes = await request(app.getHttpServer())
      .post(`/api/rides/${rideId}/book`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        seats: 2,
      })
      .expect(201);

    bookingId = bookingRes.body._id;
  });

  afterAll(async () => {
    await app.close();
    await mongod.stop();
    delete process.env.STRIPE_SECRET_KEY;
  });

  describe('POST /api/payments/checkout-session', () => {
    it('should create a checkout session', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/payments/checkout-session')
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({ bookingId })
        .expect(201);

      expect(res.body).toHaveProperty('url');
      expect(res.body).toHaveProperty('sessionId');
      expect(res.body.url).toContain('checkout.stripe.com');
    });

    it('should reject without authentication', async () => {
      await request(app.getHttpServer())
        .post('/api/payments/checkout-session')
        .send({ bookingId })
        .expect(401);
    });

    it('should reject with invalid bookingId', async () => {
      await request(app.getHttpServer())
        .post('/api/payments/checkout-session')
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({ bookingId: 'invalid-id' })
        .expect(500);
    });
  });

  describe('POST /api/payments/payment-intent', () => {
    it('should create a payment intent for mobile', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/payments/payment-intent')
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({ bookingId })
        .expect(201);

      expect(res.body).toHaveProperty('clientSecret');
      expect(res.body).toHaveProperty('amount');
      expect(res.body.amount).toBe(50); // 25 * 2 seats
    });

    it('should reject without authentication', async () => {
      await request(app.getHttpServer())
        .post('/api/payments/payment-intent')
        .send({ bookingId })
        .expect(401);
    });

    it('should reject with invalid bookingId', async () => {
      await request(app.getHttpServer())
        .post('/api/payments/payment-intent')
        .set('Authorization', `Bearer ${passengerToken}`)
        .send({ bookingId: 'invalid-id' })
        .expect(500);
    });
  });

  describe('GET /api/payments/status/:bookingId', () => {
    it('should return payment status', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/payments/status/${bookingId}`)
        .set('Authorization', `Bearer ${passengerToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('paymentStatus');
      expect(res.body).toHaveProperty('status');
      expect(res.body.paymentStatus).toBe('unpaid');
      expect(res.body.status).toBe('confirmed');
    });

    it('should reject without authentication', async () => {
      await request(app.getHttpServer()).get(`/api/payments/status/${bookingId}`).expect(401);
    });

    it('should reject with invalid bookingId', async () => {
      await request(app.getHttpServer())
        .get('/api/payments/status/invalid-id')
        .set('Authorization', `Bearer ${passengerToken}`)
        .expect(500);
    });
  });

  describe('POST /api/payments/webhook', () => {
    it('should reject invalid webhook signature', async () => {
      await request(app.getHttpServer())
        .post('/api/payments/webhook')
        .set('stripe-signature', 'test-signature')
        .send(Buffer.from('test-payload'))
        .expect(400);
    });
  });
});
