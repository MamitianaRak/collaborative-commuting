import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
jest.mock('expo-server-sdk', () => ({
  Expo: jest.fn().mockImplementation(() => ({})),
}));

import { RidesService } from './rides.service';
import { PushService } from '../notifications/push.service';
import { Types } from 'mongoose';

const mockRideId = new Types.ObjectId();
const mockUserId = new Types.ObjectId();
const mockDriverId = new Types.ObjectId();

const mockRide = {
  _id: mockRideId,
  driver: mockDriverId,
  departure: 'Antananarivo',
  destination: 'Antsirabe',
  date: new Date('2099-04-01'),
  time: '08:00',
  totalSeats: 3,
  price: 15000,
  status: 'pending',
  isImmediate: false,
  createdAt: new Date(),
  updatedAt: new Date(),
  toObject: function () {
    return { ...this };
  },
  save: jest.fn().mockResolvedValue(true),
};

const mockBooking = {
  _id: new Types.ObjectId(),
  ride: mockRideId,
  user: mockUserId,
  seats: 1,
  status: 'confirmed',
  save: jest.fn().mockResolvedValue(true),
};

const mockRideModel = {
  create: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  countDocuments: jest.fn(),
};

const mockBookingModel = {
  create: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  updateMany: jest.fn(),
  aggregate: jest.fn(),
};

const mockUserModel = {
  findByIdAndUpdate: jest.fn(),
  findById: jest.fn().mockReturnValue({
    select: jest.fn().mockResolvedValue({ blockedUsers: [] }),
  }),
  find: jest.fn().mockResolvedValue([]),
};

describe('RidesService', () => {
  let service: RidesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RidesService,
        { provide: getModelToken('Ride'), useValue: mockRideModel },
        { provide: getModelToken('Booking'), useValue: mockBookingModel },
        { provide: getModelToken('User'), useValue: mockUserModel },
        { provide: PushService, useValue: { sendToTokens: jest.fn() } },
      ],
    }).compile();

    service = module.get<RidesService>(RidesService);
    jest.clearAllMocks();
  });

  describe('createRide', () => {
    it('should create a ride and update user', async () => {
      mockRideModel.create.mockResolvedValue(mockRide);
      mockUserModel.findByIdAndUpdate.mockResolvedValue(true);
      mockBookingModel.aggregate.mockResolvedValue([]);

      const result = await service.createRide(mockDriverId.toString(), {
        departure: 'Antananarivo',
        destination: 'Antsirabe',
        date: '2099-04-01',
        time: '08:00',
        availableSeats: 3,
        price: 15000,
      });

      expect(mockRideModel.create).toHaveBeenCalled();
      expect(mockUserModel.findByIdAndUpdate).toHaveBeenCalledWith(
        mockDriverId.toString(),
        expect.objectContaining({ $set: { isDriver: true } }),
      );
      expect(result.availableSeats).toBe(3);
    });

    it('should set expiresAt for immediate rides', async () => {
      mockRideModel.create.mockResolvedValue(mockRide);
      mockUserModel.findByIdAndUpdate.mockResolvedValue(true);
      mockBookingModel.aggregate.mockResolvedValue([]);

      await service.createRide(mockDriverId.toString(), {
        departure: 'Antananarivo',
        destination: 'Campus',
        date: '2099-04-01',
        time: '08:00',
        availableSeats: 2,
        price: 5000,
        isImmediate: true,
      });

      const createArg = mockRideModel.create.mock.calls[0][0];
      expect(createArg.isImmediate).toBe(true);
      expect(createArg.expiresAt).toBeDefined();
    });
  });

  describe('findById', () => {
    it('should return a ride with bookings', async () => {
      const populateMock = jest.fn().mockResolvedValue(mockRide);
      mockRideModel.findById.mockReturnValue({ populate: populateMock });
      mockBookingModel.aggregate.mockResolvedValue([]);
      mockBookingModel.find.mockReturnValue({ populate: jest.fn().mockResolvedValue([]) });

      const result = await service.findById(mockRideId.toString());
      expect(result.departure).toBe('Antananarivo');
    });

    it('should throw NotFoundException for unknown ride', async () => {
      const populateMock = jest.fn().mockResolvedValue(null);
      mockRideModel.findById.mockReturnValue({ populate: populateMock });

      await expect(service.findById('unknown')).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteRide', () => {
    it('should soft-delete ride and cancel bookings', async () => {
      mockRideModel.findById.mockResolvedValue({ ...mockRide, driver: mockDriverId });
      mockBookingModel.updateMany.mockResolvedValue({ modifiedCount: 2 });

      const result = await service.deleteRide(mockRideId.toString(), mockDriverId.toString());

      expect(mockRide.save).toHaveBeenCalled();
      expect(mockBookingModel.updateMany).toHaveBeenCalledWith(
        { ride: mockRideId.toString(), status: { $ne: 'cancelled' } },
        { $set: { status: 'cancelled' } },
      );
      expect(result.message).toBe('Ride cancelled successfully');
    });

    it('should throw ForbiddenException if not the driver', async () => {
      mockRideModel.findById.mockResolvedValue({ ...mockRide, driver: mockDriverId });

      await expect(
        service.deleteRide(mockRideId.toString(), mockUserId.toString()),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('bookRide', () => {
    it('should create a booking', async () => {
      mockRideModel.findById.mockResolvedValue({ ...mockRide, driver: mockDriverId });
      mockBookingModel.aggregate.mockResolvedValue([]);
      mockBookingModel.findOne.mockResolvedValue(null);
      mockBookingModel.create.mockResolvedValue(mockBooking);
      mockUserModel.findByIdAndUpdate.mockResolvedValue(true);

      const result = await service.bookRide(mockRideId.toString(), mockUserId.toString(), {
        seats: 1,
      });

      expect(mockBookingModel.create).toHaveBeenCalledWith({
        ride: mockRideId.toString(),
        user: mockUserId.toString(),
        seats: 1,
        status: 'confirmed',
      });
      expect(result.seats).toBe(1);
    });

    it('should throw ForbiddenException if driver books own ride', async () => {
      mockRideModel.findById.mockResolvedValue({ ...mockRide, driver: mockDriverId });

      await expect(
        service.bookRide(mockRideId.toString(), mockDriverId.toString(), { seats: 1 }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException if already booked', async () => {
      mockRideModel.findById.mockResolvedValue({ ...mockRide, driver: mockDriverId });
      mockBookingModel.aggregate.mockResolvedValue([]);
      mockBookingModel.findOne.mockResolvedValue(mockBooking);

      await expect(
        service.bookRide(mockRideId.toString(), mockUserId.toString(), { seats: 1 }),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw BadRequestException if not enough seats', async () => {
      mockRideModel.findById.mockResolvedValue({ ...mockRide, driver: mockDriverId });
      mockBookingModel.aggregate.mockResolvedValue([{ totalBooked: 3 }]);
      mockBookingModel.findOne.mockResolvedValue(null);

      await expect(
        service.bookRide(mockRideId.toString(), mockUserId.toString(), { seats: 1 }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw ForbiddenException if passenger blocked the driver', async () => {
      mockRideModel.findById.mockResolvedValue({ ...mockRide, driver: mockDriverId });
      mockUserModel.findById
        .mockReturnValueOnce({
          select: jest.fn().mockResolvedValue({ blockedUsers: [mockDriverId] }),
        })
        .mockReturnValueOnce({ select: jest.fn().mockResolvedValue({ blockedUsers: [] }) });

      await expect(
        service.bookRide(mockRideId.toString(), mockUserId.toString(), { seats: 1 }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException if driver blocked the passenger', async () => {
      mockRideModel.findById.mockResolvedValue({ ...mockRide, driver: mockDriverId });
      mockUserModel.findById
        .mockReturnValueOnce({ select: jest.fn().mockResolvedValue({ blockedUsers: [] }) })
        .mockReturnValueOnce({
          select: jest.fn().mockResolvedValue({ blockedUsers: [mockUserId] }),
        });

      await expect(
        service.bookRide(mockRideId.toString(), mockUserId.toString(), { seats: 1 }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('cancelBooking', () => {
    it('should cancel a booking', async () => {
      mockBookingModel.findOne.mockResolvedValue(mockBooking);

      const result = await service.cancelBooking(mockRideId.toString(), mockUserId.toString());
      expect(result.message).toBe('Booking cancelled successfully');
    });

    it('should throw NotFoundException if no booking', async () => {
      mockBookingModel.findOne.mockResolvedValue(null);

      await expect(
        service.cancelBooking(mockRideId.toString(), mockUserId.toString()),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('completeRide', () => {
    it('marks ride as completed when caller is the driver', async () => {
      const mockRideDoc = {
        ...mockRide,
        driver: mockDriverId,
        status: 'confirmed',
        save: jest.fn().mockResolvedValue(undefined),
      };
      mockRideModel.findById.mockResolvedValue(mockRideDoc);

      const result = await service.completeRide(mockRideId.toString(), mockDriverId.toString());

      expect(mockRideDoc.status).toBe('completed');
      expect(mockRideDoc.save).toHaveBeenCalled();
      expect(result).toEqual({ message: 'Ride completed successfully' });
    });

    it('throws ForbiddenException when caller is not the driver', async () => {
      const mockRideDoc = { ...mockRide, driver: mockDriverId, status: 'confirmed' };
      mockRideModel.findById.mockResolvedValue(mockRideDoc);

      await expect(
        service.completeRide(mockRideId.toString(), mockUserId.toString()),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws NotFoundException when ride does not exist', async () => {
      mockRideModel.findById.mockResolvedValue(null);

      await expect(
        service.completeRide(mockRideId.toString(), mockDriverId.toString()),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException when ride is already completed', async () => {
      const mockRideDoc = { ...mockRide, driver: mockDriverId, status: 'completed' };
      mockRideModel.findById.mockResolvedValue(mockRideDoc);

      await expect(
        service.completeRide(mockRideId.toString(), mockDriverId.toString()),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when ride is cancelled', async () => {
      const mockRideDoc = { ...mockRide, driver: mockDriverId, status: 'cancelled' };
      mockRideModel.findById.mockResolvedValue(mockRideDoc);

      await expect(
        service.completeRide(mockRideId.toString(), mockDriverId.toString()),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getChatAccess', () => {
    const mockPassengerId = new Types.ObjectId();
    const mockBookingId = new Types.ObjectId();

    it('returns allowed=true with driver info for a passenger with confirmed booking', async () => {
      const mockRideDoc = {
        ...mockRide,
        driver: { _id: mockDriverId, firstName: 'Jean', lastName: 'Dupont' },
        status: 'confirmed',
      };
      const mockBookingDoc = {
        _id: mockBookingId,
        ride: mockRideId,
        user: mockPassengerId,
        status: 'confirmed',
      };
      mockRideModel.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockRideDoc),
      });
      mockBookingModel.findOne.mockResolvedValue(mockBookingDoc);

      const result = await service.getChatAccess(mockRideId.toString(), mockPassengerId.toString());

      expect(result.allowed).toBe(true);
      expect(result.partnerId).toBe(mockDriverId.toString());
      expect(result.partnerName).toBe('Jean Dupont');
    });

    it('returns allowed=true for the driver when a passenger has confirmed booking', async () => {
      const mockRideDoc = {
        ...mockRide,
        driver: { _id: mockDriverId, firstName: 'Jean', lastName: 'Dupont' },
        status: 'confirmed',
      };
      const mockBookingDoc = {
        _id: mockBookingId,
        ride: mockRideId,
        user: { _id: mockPassengerId, firstName: 'Marie', lastName: 'Rakoto' },
        status: 'confirmed',
      };
      mockRideModel.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockRideDoc),
      });
      mockBookingModel.findOne.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockBookingDoc),
      });

      const result = await service.getChatAccess(mockRideId.toString(), mockDriverId.toString());

      expect(result.allowed).toBe(true);
      expect(result.partnerId).toBe(mockPassengerId.toString());
    });

    it('returns allowed=false when ride is completed', async () => {
      const mockRideDoc = {
        ...mockRide,
        driver: { _id: mockDriverId, firstName: 'Jean', lastName: 'Dupont' },
        status: 'completed',
      };
      mockRideModel.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockRideDoc),
      });

      const result = await service.getChatAccess(mockRideId.toString(), mockPassengerId.toString());

      expect(result.allowed).toBe(false);
    });

    it('returns allowed=false when no confirmed booking found', async () => {
      const mockRideDoc = {
        ...mockRide,
        driver: { _id: mockDriverId, firstName: 'Jean', lastName: 'Dupont' },
        status: 'confirmed',
      };
      mockRideModel.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockRideDoc),
      });
      mockBookingModel.findOne.mockResolvedValue(null);

      const result = await service.getChatAccess(mockRideId.toString(), mockPassengerId.toString());

      expect(result.allowed).toBe(false);
    });

    it('throws NotFoundException when ride does not exist', async () => {
      mockRideModel.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(null),
      });

      await expect(
        service.getChatAccess(mockRideId.toString(), mockPassengerId.toString()),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
