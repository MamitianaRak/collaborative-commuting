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
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: getModelToken('Booking'), useValue: mockBookingModel },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('createCheckoutSession', () => {
    it('retourne une URL de session Stripe', async () => {
      const result = await service.createCheckoutSession(
        mockBookingId.toString(),
        'http://localhost:5173',
      );

      expect(result.url).toBe('https://checkout.stripe.com/pay/cs_test_session123');
      expect(result.sessionId).toBe('cs_test_session123');
      expect(mockBookingModel.findByIdAndUpdate).toHaveBeenCalledWith(
        mockBookingId.toString(),
        { stripeSessionId: 'cs_test_session123' },
      );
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

      await expect(
        service.getPaymentStatus(mockBookingId.toString()),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
