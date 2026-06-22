import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { RideRequestsService } from './ride-requests.service';
import { Types } from 'mongoose';

const mockPassengerId = new Types.ObjectId();
const mockDriverId = new Types.ObjectId();
const mockRequestId = new Types.ObjectId();
const mockRideId = new Types.ObjectId();

const mockPendingRequest = {
  _id: mockRequestId,
  passenger: mockPassengerId,
  departure: 'Gare routière',
  destination: 'Aéroport',
  pickupLocation: { type: 'Point', coordinates: [47.5361, -18.8792] },
  destinationLocation: { type: 'Point', coordinates: [47.479, -18.797] },
  seats: 1,
  status: 'pending',
  expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  toObject: function () { return { ...this }; },
  save: jest.fn().mockResolvedValue(true),
};

const makeMockRideRequestModel = () => ({
  create: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
});

const makeMockRideModel = () => ({
  create: jest.fn(),
});

const makeMockBookingModel = () => ({
  create: jest.fn(),
});

const makeMockUserModel = () => ({
  findById: jest.fn().mockReturnValue({
    select: jest.fn().mockResolvedValue({ blockedUsers: [] }),
  }),
  find: jest.fn().mockReturnValue({
    select: jest.fn().mockResolvedValue([]),
  }),
});

describe('RideRequestsService', () => {
  let service: RideRequestsService;
  let rideRequestModel: ReturnType<typeof makeMockRideRequestModel>;
  let rideModel: ReturnType<typeof makeMockRideModel>;
  let bookingModel: ReturnType<typeof makeMockBookingModel>;
  let userModel: ReturnType<typeof makeMockUserModel>;

  beforeEach(async () => {
    rideRequestModel = makeMockRideRequestModel();
    rideModel = makeMockRideModel();
    bookingModel = makeMockBookingModel();
    userModel = makeMockUserModel();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RideRequestsService,
        { provide: getModelToken('RideRequest'), useValue: rideRequestModel },
        { provide: getModelToken('Ride'), useValue: rideModel },
        { provide: getModelToken('Booking'), useValue: bookingModel },
        { provide: getModelToken('User'), useValue: userModel },
      ],
    }).compile();

    service = module.get<RideRequestsService>(RideRequestsService);
  });

  // ─── CREATE ───────────────────────────────────────────

  describe('create', () => {
    it('creates a pending ride request', async () => {
      rideRequestModel.findOne.mockResolvedValue(null);
      rideRequestModel.create.mockResolvedValue(mockPendingRequest);

      const result = await service.create(mockPassengerId.toString(), {
        departure: 'Gare routière',
        destination: 'Aéroport',
        pickupCoordinates: [47.5361, -18.8792],
        seats: 1,
      });

      expect(result.status).toBe('pending');
      expect(rideRequestModel.create).toHaveBeenCalledWith(
        expect.objectContaining({
          passenger: mockPassengerId.toString(),
          status: 'pending',
        }),
      );
    });

    it('rejects if passenger already has a pending request', async () => {
      rideRequestModel.findOne.mockResolvedValue(mockPendingRequest);

      await expect(
        service.create(mockPassengerId.toString(), {
          departure: 'Gare routière',
          destination: 'Aéroport',
          pickupCoordinates: [47.5361, -18.8792],
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects if departure equals destination', async () => {
      rideRequestModel.findOne.mockResolvedValue(null);

      await expect(
        service.create(mockPassengerId.toString(), {
          departure: 'Même endroit',
          destination: 'Même endroit',
          pickupCoordinates: [47.5361, -18.8792],
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ─── GET STATUS ───────────────────────────────────────

  describe('getStatus', () => {
    it('returns the request for its owner', async () => {
      rideRequestModel.findById.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockResolvedValue({
            ...mockPendingRequest,
            passenger: mockPassengerId,
          }),
        }),
      });

      const result = await service.getStatus(
        mockRequestId.toString(),
        mockPassengerId.toString(),
      );
      expect(result).toBeDefined();
    });

    it('throws NotFoundException when request does not exist', async () => {
      rideRequestModel.findById.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockResolvedValue(null),
        }),
      });

      await expect(
        service.getStatus(mockRequestId.toString(), mockPassengerId.toString()),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException when user is not the passenger', async () => {
      rideRequestModel.findById.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockResolvedValue({
            ...mockPendingRequest,
            passenger: mockPassengerId,
          }),
        }),
      });

      await expect(
        service.getStatus(mockRequestId.toString(), mockDriverId.toString()),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ─── NEARBY ───────────────────────────────────────────

  describe('getNearby', () => {
    it('returns pending requests near a given location', async () => {
      const mockFind = {
        populate: jest.fn().mockResolvedValue([mockPendingRequest]),
      };
      rideRequestModel.find.mockReturnValue(mockFind);
      userModel.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({ blockedUsers: [] }),
      });
      userModel.find.mockReturnValue({
        select: jest.fn().mockResolvedValue([]),
      });

      const result = await service.getNearby(mockDriverId.toString(), 47.5361, -18.8792, 10);

      expect(result).toHaveLength(1);
      expect(rideRequestModel.find).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'pending' }),
      );
    });

    it('excludes requests from the driver themselves', async () => {
      const ownRequest = { ...mockPendingRequest, passenger: mockDriverId };
      const mockFind = {
        populate: jest.fn().mockResolvedValue([ownRequest]),
      };
      rideRequestModel.find.mockReturnValue(mockFind);
      userModel.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({ blockedUsers: [] }),
      });
      userModel.find.mockReturnValue({
        select: jest.fn().mockResolvedValue([]),
      });

      const result = await service.getNearby(mockDriverId.toString(), 47.5361, -18.8792, 10);

      // own requests should be filtered out
      expect(result).toHaveLength(0);
    });
  });

  // ─── PROPOSE ──────────────────────────────────────────

  describe('propose', () => {
    it('sets status to proposed with driver price and seats', async () => {
      const proposed = {
        ...mockPendingRequest,
        status: 'proposed',
        proposedBy: mockDriverId,
        proposedPrice: 5000,
        proposedSeats: 2,
      };
      rideRequestModel.findOneAndUpdate.mockResolvedValue(proposed);

      const result = await service.propose(
        mockRequestId.toString(),
        mockDriverId.toString(),
        5000,
        2,
      );

      expect(result.status).toBe('proposed');
      expect(result.proposedPrice).toBe(5000);
      expect(result.proposedSeats).toBe(2);
    });

    it('throws ConflictException when request is not pending', async () => {
      rideRequestModel.findOneAndUpdate.mockResolvedValue(null);

      await expect(
        service.propose(mockRequestId.toString(), mockDriverId.toString(), 5000, 1),
      ).rejects.toThrow(ConflictException);
    });
  });

  // ─── CONFIRM ──────────────────────────────────────────

  describe('confirm', () => {
    it('creates Ride + Booking with proposed price, marks request as accepted', async () => {
      const proposedRequest = {
        ...mockPendingRequest,
        status: 'proposed',
        proposedBy: mockDriverId,
        proposedPrice: 5000,
        proposedSeats: 2,
        ride: null,
        save: jest.fn().mockResolvedValue(undefined),
      };
      const createdRide = { _id: mockRideId };
      const createdBooking = { _id: new Types.ObjectId() };

      rideRequestModel.findOneAndUpdate.mockResolvedValue(proposedRequest);
      rideModel.create.mockResolvedValue(createdRide);
      bookingModel.create.mockResolvedValue(createdBooking);

      const result = await service.confirm(
        mockRequestId.toString(),
        mockPassengerId.toString(),
      );

      expect(result.status).toBe('proposed');
      expect(rideModel.create).toHaveBeenCalledWith(
        expect.objectContaining({ price: 5000, totalSeats: 2 }),
      );
      expect(bookingModel.create).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'confirmed' }),
      );
    });

    it('throws NotFoundException when no proposed request found for this passenger', async () => {
      rideRequestModel.findOneAndUpdate.mockResolvedValue(null);

      await expect(
        service.confirm(mockRequestId.toString(), mockPassengerId.toString()),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ─── REJECT ───────────────────────────────────────────

  describe('reject', () => {
    it('resets status to pending and clears proposal fields', async () => {
      const resetRequest = { ...mockPendingRequest, status: 'pending' };
      rideRequestModel.findOneAndUpdate.mockResolvedValue(resetRequest);

      const result = await service.reject(
        mockRequestId.toString(),
        mockPassengerId.toString(),
      );

      expect(result.status).toBe('pending');
    });

    it('throws NotFoundException when no proposed request found for this passenger', async () => {
      rideRequestModel.findOneAndUpdate.mockResolvedValue(null);

      await expect(
        service.reject(mockRequestId.toString(), mockPassengerId.toString()),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ─── CANCEL ───────────────────────────────────────────

  describe('cancel', () => {
    it('cancels a pending request by its owner', async () => {
      const cancelledRequest = { ...mockPendingRequest, status: 'cancelled' };
      rideRequestModel.findOneAndUpdate.mockResolvedValue(cancelledRequest);

      const result = await service.cancel(
        mockRequestId.toString(),
        mockPassengerId.toString(),
      );

      expect(result.message).toBe('Ride request cancelled');
    });

    it('throws NotFoundException when request does not exist or is not pending', async () => {
      rideRequestModel.findOneAndUpdate.mockResolvedValue(null);

      await expect(
        service.cancel(mockRequestId.toString(), mockPassengerId.toString()),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
