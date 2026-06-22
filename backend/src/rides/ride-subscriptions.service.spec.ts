import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { RideSubscriptionsService } from './ride-subscriptions.service';
import { Types } from 'mongoose';

const mockSubscriptionId = new Types.ObjectId();
const mockDriverId = new Types.ObjectId();
const mockOtherUserId = new Types.ObjectId();

const buildMockSubscription = (overrides: Record<string, unknown> = {}) => ({
  _id: mockSubscriptionId,
  driver: mockDriverId,
  departure: 'Antananarivo',
  destination: 'Antsirabe',
  daysOfWeek: [1, 3, 5],
  time: '08:00',
  totalSeats: 3,
  price: 15000,
  approvalMode: 'automatic',
  active: true,
  startDate: new Date('2020-01-01'),
  endDate: undefined,
  save: jest.fn().mockResolvedValue(true),
  ...overrides,
});

const mockSubscriptionModel = {
  create: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
};

const mockRideModel = {
  create: jest.fn(),
  findOne: jest.fn(),
  updateMany: jest.fn(),
};

describe('RideSubscriptionsService', () => {
  let service: RideSubscriptionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RideSubscriptionsService,
        { provide: getModelToken('RideSubscription'), useValue: mockSubscriptionModel },
        { provide: getModelToken('Ride'), useValue: mockRideModel },
      ],
    }).compile();

    service = module.get<RideSubscriptionsService>(RideSubscriptionsService);
    jest.clearAllMocks();
    mockRideModel.findOne.mockResolvedValue(null);
  });

  describe('create', () => {
    it('should create a subscription and generate upcoming rides', async () => {
      const mockSubscription = buildMockSubscription();
      mockSubscriptionModel.create.mockResolvedValue(mockSubscription);
      mockRideModel.create.mockResolvedValue({});

      const result = await service.create(mockDriverId.toString(), {
        departure: 'Antananarivo',
        destination: 'Antsirabe',
        daysOfWeek: [1, 3, 5],
        time: '08:00',
        availableSeats: 3,
        price: 15000,
      });

      expect(mockSubscriptionModel.create).toHaveBeenCalled();
      expect(result).toBe(mockSubscription);
    });

    it('should deduplicate daysOfWeek', async () => {
      const mockSubscription = buildMockSubscription();
      mockSubscriptionModel.create.mockResolvedValue(mockSubscription);

      await service.create(mockDriverId.toString(), {
        departure: 'Antananarivo',
        destination: 'Antsirabe',
        daysOfWeek: [1, 1, 3],
        time: '08:00',
        availableSeats: 3,
        price: 15000,
      });

      const createArg = mockSubscriptionModel.create.mock.calls[0][0];
      expect(createArg.daysOfWeek).toEqual([1, 3]);
    });
  });

  describe('findAllForUser', () => {
    it('should return subscriptions for the given driver', async () => {
      const sortMock = jest.fn().mockResolvedValue([buildMockSubscription()]);
      mockSubscriptionModel.find.mockReturnValue({ sort: sortMock });

      const result = await service.findAllForUser(mockDriverId.toString());

      expect(mockSubscriptionModel.find).toHaveBeenCalledWith({ driver: mockDriverId.toString() });
      expect(result).toHaveLength(1);
    });
  });

  describe('findById', () => {
    it('should throw NotFoundException if subscription does not exist', async () => {
      mockSubscriptionModel.findById.mockResolvedValue(null);

      await expect(service.findById(mockSubscriptionId.toString(), mockDriverId.toString())).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if user is not the owner', async () => {
      mockSubscriptionModel.findById.mockResolvedValue(buildMockSubscription());

      await expect(
        service.findById(mockSubscriptionId.toString(), mockOtherUserId.toString()),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should return the subscription if user is the owner', async () => {
      const mockSubscription = buildMockSubscription();
      mockSubscriptionModel.findById.mockResolvedValue(mockSubscription);

      const result = await service.findById(mockSubscriptionId.toString(), mockDriverId.toString());

      expect(result).toBe(mockSubscription);
    });
  });

  describe('update', () => {
    it('should update allowed fields and regenerate rides when active', async () => {
      const mockSubscription = buildMockSubscription();
      mockSubscriptionModel.findById.mockResolvedValue(mockSubscription);
      mockRideModel.create.mockResolvedValue({});

      const result = await service.update(mockSubscriptionId.toString(), mockDriverId.toString(), {
        price: 20000,
        time: '09:00',
      });

      expect(mockSubscription.save).toHaveBeenCalled();
      expect(result.price).toBe(20000);
      expect(result.time).toBe('09:00');
    });

    it('should throw ForbiddenException if user is not the owner', async () => {
      mockSubscriptionModel.findById.mockResolvedValue(buildMockSubscription());

      await expect(
        service.update(mockSubscriptionId.toString(), mockOtherUserId.toString(), { price: 1 }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('cancel', () => {
    it('should deactivate the subscription and cancel future rides', async () => {
      const mockSubscription = buildMockSubscription();
      mockSubscriptionModel.findById.mockResolvedValue(mockSubscription);
      mockRideModel.updateMany.mockResolvedValue({ modifiedCount: 2 });

      const result = await service.cancel(mockSubscriptionId.toString(), mockDriverId.toString());

      expect(mockSubscription.active).toBe(false);
      expect(mockSubscription.save).toHaveBeenCalled();

      const updateManyArg = mockRideModel.updateMany.mock.calls[0][0];
      expect(updateManyArg.subscription).toBe(mockSubscription._id);
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      expect(updateManyArg.date.$gte.getTime()).toBe(todayStart.getTime());
      expect(mockRideModel.updateMany).toHaveBeenCalledWith(updateManyArg, {
        $set: { status: 'cancelled' },
      });
      expect(result).toEqual({ message: 'Ride subscription cancelled successfully' });
    });
  });

  describe('generateUpcomingRides', () => {
    it('should generate rides for every active subscription within the window', async () => {
      const mockSubscription = buildMockSubscription();
      mockSubscriptionModel.find.mockResolvedValue([mockSubscription]);
      mockRideModel.create.mockResolvedValue({});

      await service.generateUpcomingRides();

      expect(mockSubscriptionModel.find).toHaveBeenCalled();
      expect(mockRideModel.create).toHaveBeenCalled();
    });

    it('should skip dates where a ride was already generated', async () => {
      const mockSubscription = buildMockSubscription();
      mockSubscriptionModel.find.mockResolvedValue([mockSubscription]);
      mockRideModel.findOne.mockResolvedValue({ _id: new Types.ObjectId() });

      await service.generateUpcomingRides();

      expect(mockRideModel.create).not.toHaveBeenCalled();
    });

    it("should still generate today's ride when startDate was set later the same day", async () => {
      const now = new Date();
      const mockSubscription = buildMockSubscription({
        daysOfWeek: [now.getDay()],
        startDate: now,
      });
      mockSubscriptionModel.find.mockResolvedValue([mockSubscription]);
      mockRideModel.create.mockResolvedValue({});

      await service.generateUpcomingRides();

      const firstCallArg = mockRideModel.create.mock.calls[0][0];
      const generatedDate = new Date(firstCallArg.date as Date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      expect(generatedDate.getTime()).toBe(today.getTime());
    });
  });
});
