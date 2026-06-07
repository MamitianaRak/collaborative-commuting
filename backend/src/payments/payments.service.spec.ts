import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { Types } from 'mongoose';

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
    webhooks: {
      constructEvent: jest.fn(),
    },
  }));
});

const mockBookingId = new Types.ObjectId();
const mockRideId = new Types.ObjectId();

const mockBooking = {
  _id: mockBookingId,
  ride: {
    _id: mockRideId,
    departure: 'Paris',
    destination: 'Lyon',
    date: new Date('2026-12-31'),
    price: 25,
  },
  user: { _id: new Types.ObjectId() },
  seats: 2,
  status: 'confirmed',
  paymentStatus: 'unpaid',
  stripeSessionId: null,
};

const mockBookingModel = {
  findById: jest.fn().mockReturnValue({
    populate: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue(mockBooking),
  }),
  findByIdAndUpdate: jest.fn().mockResolvedValue(mockBooking),
};

describe('PaymentsService', () => {
  let service: PaymentsService;

  beforeEach(async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_fake_key_for_tests';
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: getModelToken('Booking'), useValue: mockBookingModel },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    delete process.env.STRIPE_SECRET_KEY;
  });

  describe('createCheckoutSession', () => {
    it('retourne une URL de session Stripe', async () => {
      const result = await service.createCheckoutSession(
        mockBookingId.toString(),
        'http://localhost:5173',
      );

      expect(result.url).toBe('https://checkout.stripe.com/pay/cs_test_session123');
      expect(result.sessionId).toBe('cs_test_session123');
      expect(mockBookingModel.findByIdAndUpdate).toHaveBeenCalledWith(mockBookingId.toString(), {
        stripeSessionId: 'cs_test_session123',
      });
    });

    it('lève NotFoundException si la réservation est introuvable', async () => {
      mockBookingModel.findById.mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(
        service.createCheckoutSession(mockBookingId.toString(), 'http://localhost:5173'),
      ).rejects.toThrow(NotFoundException);
    });

    it('lève BadRequestException si déjà payée', async () => {
      mockBookingModel.findById.mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue({ ...mockBooking, paymentStatus: 'paid' }),
      });

      await expect(
        service.createCheckoutSession(mockBookingId.toString(), 'http://localhost:5173'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('createPaymentIntent', () => {
    it('crée un PaymentIntent et retourne le clientSecret', async () => {
      const mockStripe = service['stripe'] as any;
      mockStripe.paymentIntents = {
        create: jest.fn().mockResolvedValue({
          id: 'pi_test_123',
          client_secret: 'pi_test_123_secret',
        }),
      };

      mockBookingModel.findById.mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockBooking),
      });

      const result = await service.createPaymentIntent(mockBookingId.toString());

      expect(result.clientSecret).toBe('pi_test_123_secret');
      expect(result.amount).toBe(50);
      expect(mockBookingModel.findByIdAndUpdate).toHaveBeenCalledWith(mockBookingId.toString(), {
        stripeSessionId: 'pi_test_123',
      });
    });

    it('lève NotFoundException si la réservation est introuvable', async () => {
      mockBookingModel.findById.mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.createPaymentIntent(mockBookingId.toString())).rejects.toThrow(
        NotFoundException,
      );
    });

    it('lève BadRequestException si déjà payée', async () => {
      mockBookingModel.findById.mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue({ ...mockBooking, paymentStatus: 'paid' }),
      });

      await expect(service.createPaymentIntent(mockBookingId.toString())).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('getPaymentStatus', () => {
    it('retourne le statut de paiement', async () => {
      mockBookingModel.findById.mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue({
          paymentStatus: 'unpaid',
          status: 'confirmed',
          stripeSessionId: null,
        }),
      });

      const result = await service.getPaymentStatus(mockBookingId.toString());

      expect(result.paymentStatus).toBe('unpaid');
      expect(result.status).toBe('confirmed');
    });

    it('lève NotFoundException si la réservation est introuvable', async () => {
      mockBookingModel.findById.mockReturnValueOnce({
        populate: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.getPaymentStatus(mockBookingId.toString())).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('handleWebhook - PaymentIntent events', () => {
    it('met à jour paymentStatus à paid pour payment_intent.succeeded', async () => {
      const payload = Buffer.from('test');
      const signature = 'test_sig';
      const event = {
        type: 'payment_intent.succeeded',
        data: {
          object: {
            metadata: { bookingId: mockBookingId.toString() },
          },
        },
      };

      const mockStripe = service['stripe'] as any;
      mockStripe.webhooks = {
        constructEvent: jest.fn().mockReturnValue(event),
      };

      const result = await service.handleWebhook(payload, signature);

      expect(result.received).toBe(true);
      expect(mockBookingModel.findByIdAndUpdate).toHaveBeenCalledWith(mockBookingId.toString(), {
        paymentStatus: 'paid',
        status: 'confirmed',
      });
    });

    it('met à jour paymentStatus à failed pour payment_intent.payment_failed', async () => {
      const payload = Buffer.from('test');
      const signature = 'test_sig';
      const event = {
        type: 'payment_intent.payment_failed',
        data: {
          object: {
            metadata: { bookingId: mockBookingId.toString() },
          },
        },
      };

      const mockStripe = service['stripe'] as any;
      mockStripe.webhooks = {
        constructEvent: jest.fn().mockReturnValue(event),
      };

      const result = await service.handleWebhook(payload, signature);

      expect(result.received).toBe(true);
      expect(mockBookingModel.findByIdAndUpdate).toHaveBeenCalledWith(mockBookingId.toString(), {
        paymentStatus: 'failed',
      });
    });
  });
});
