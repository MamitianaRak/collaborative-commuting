import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { UsersService } from './users.service';
import { NotFoundException, ForbiddenException } from '@nestjs/common';

const mockUser = {
  _id: 'user1',
  firstName: 'John',
  lastName: 'Doe',
  email: 'john@test.com',
  photo: null,
  bio: 'Test bio',
  isDriver: false,
  rating: 4.5,
  ratingCount: 10,
  ridesOffered: [],
  ridesTaken: [],
  createdAt: new Date(),
  save: jest.fn().mockResolvedValue(true),
  toString: () => 'user1',
};

const mockRide = {
  _id: 'ride1',
  driver: 'user1',
  departure: 'Tana',
  destination: 'Antsirabe',
  date: new Date(),
};

const mockBooking = {
  _id: 'booking1',
  ride: mockRide,
  user: 'user2',
  seats: 2,
  status: 'confirmed',
  createdAt: new Date(),
};

const createMockModel = (data: unknown[] = []) => {
  const chainable = {
    select: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    populate: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue(data),
    then: jest.fn((resolve) => resolve(data)),
  };

  // Make the chainable thenable so await works
  Object.defineProperty(chainable, 'then', {
    value: (resolve: (value: unknown) => void) => Promise.resolve(data).then(resolve),
  });

  return chainable;
};

describe('UsersService', () => {
  let service: UsersService;
  let userModel: Record<string, jest.Mock>;
  let bookingModel: Record<string, jest.Mock>;
  let rideModel: Record<string, jest.Mock>;

  beforeEach(async () => {
    userModel = {
      findById: jest.fn(),
      findByIdAndUpdate: jest.fn(),
    };

    bookingModel = {
      find: jest.fn(),
    };

    rideModel = {
      find: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getModelToken('User'), useValue: userModel },
        { provide: getModelToken('Booking'), useValue: bookingModel },
        { provide: getModelToken('Ride'), useValue: rideModel },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  describe('findById', () => {
    it('should return a user without password', async () => {
      const chain = { select: jest.fn().mockResolvedValue(mockUser) };
      userModel.findById.mockReturnValue(chain);

      const result = await service.findById('user1');
      expect(result).toEqual(mockUser);
      expect(chain.select).toHaveBeenCalledWith('-password');
    });

    it('should throw NotFoundException if user not found', async () => {
      const chain = { select: jest.fn().mockResolvedValue(null) };
      userModel.findById.mockReturnValue(chain);

      await expect(service.findById('unknown')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getPublicProfile', () => {
    it('should return only public fields', async () => {
      const chain = { select: jest.fn().mockResolvedValue(mockUser) };
      userModel.findById.mockReturnValue(chain);

      const result = await service.getPublicProfile('user1');
      expect(result).toHaveProperty('firstName', 'John');
      expect(result).toHaveProperty('rating', 4.5);
      expect(result).not.toHaveProperty('email');
      expect(result).not.toHaveProperty('password');
    });

    it('should include driver preferences', async () => {
      const userWithPreferences = {
        ...mockUser,
        preferences: { music: true, silence: false, animals: true, smoker: false },
      };
      const chain = { select: jest.fn().mockResolvedValue(userWithPreferences) };
      userModel.findById.mockReturnValue(chain);

      const result = await service.getPublicProfile('user1');
      expect(result.preferences).toEqual({
        music: true,
        silence: false,
        animals: true,
        smoker: false,
      });
    });
  });

  describe('updateProfile', () => {
    it('should update own profile', async () => {
      const updated = { ...mockUser, bio: 'Updated' };
      const chain = { select: jest.fn().mockResolvedValue(updated) };
      userModel.findByIdAndUpdate.mockReturnValue(chain);

      const result = await service.updateProfile('user1', 'user1', { bio: 'Updated' });
      expect(result.bio).toBe('Updated');
    });

    it('should throw ForbiddenException when updating other profile', async () => {
      await expect(service.updateProfile('user1', 'user2', { bio: 'Hacked' })).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw NotFoundException if user not found', async () => {
      const chain = { select: jest.fn().mockResolvedValue(null) };
      userModel.findByIdAndUpdate.mockReturnValue(chain);

      await expect(service.updateProfile('user1', 'user1', { bio: 'Test' })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should update driver preferences', async () => {
      const preferences = { music: true, silence: false, animals: true, smoker: false };
      const updated = { ...mockUser, preferences };
      const chain = { select: jest.fn().mockResolvedValue(updated) };
      userModel.findByIdAndUpdate.mockReturnValue(chain);

      const result = await service.updateProfile('user1', 'user1', { preferences });

      expect(userModel.findByIdAndUpdate).toHaveBeenCalledWith(
        'user1',
        { $set: { preferences } },
        { new: true },
      );
      expect(result.preferences).toEqual(preferences);
    });
  });

  describe('rateUser', () => {
    it('should calculate new rating correctly', async () => {
      const user = {
        ...mockUser,
        rating: 4.0,
        ratingCount: 4,
        save: jest.fn().mockResolvedValue(true),
      };
      userModel.findById.mockResolvedValue(user);

      const result = await service.rateUser('user1', 'user2', { rating: 5 });
      // (4.0 * 4 + 5) / 5 = 4.2
      expect(result.rating).toBe(4.2);
      expect(result.ratingCount).toBe(5);
    });

    it('should set first rating directly', async () => {
      const user = {
        ...mockUser,
        rating: 0,
        ratingCount: 0,
        save: jest.fn().mockResolvedValue(true),
      };
      userModel.findById.mockResolvedValue(user);

      const result = await service.rateUser('user1', 'user2', { rating: 3 });
      expect(result.rating).toBe(3);
      expect(result.ratingCount).toBe(1);
    });

    it('should throw ForbiddenException on self-rating', async () => {
      await expect(service.rateUser('user1', 'user1', { rating: 5 })).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw NotFoundException if target user not found', async () => {
      userModel.findById.mockResolvedValue(null);

      await expect(service.rateUser('unknown', 'user2', { rating: 5 })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getUserRides', () => {
    it('should return rides as driver and passenger', async () => {
      const driverChain = createMockModel([mockRide]);
      rideModel.find.mockReturnValue(driverChain);

      const bookingChain = createMockModel([mockBooking]);
      bookingModel.find.mockReturnValue(bookingChain);

      const result = await service.getUserRides('user1');
      expect(result).toHaveProperty('ridesAsDriver');
      expect(result).toHaveProperty('ridesAsPassenger');
    });
  });

  describe('getUserBookings', () => {
    it('should return bookings as passenger and as driver', async () => {
      const passengerChain = createMockModel([mockBooking]);
      bookingModel.find.mockReturnValueOnce(passengerChain);

      const driverRidesChain = createMockModel([{ _id: 'ride1' }]);
      rideModel.find.mockReturnValue(driverRidesChain);

      const driverBookingsChain = createMockModel([]);
      bookingModel.find.mockReturnValueOnce(driverBookingsChain);

      const result = await service.getUserBookings('user1');
      expect(result).toHaveProperty('asPassenger');
      expect(result).toHaveProperty('asDriver');
    });

    it('should return passenger booking with populated ride', async () => {
      const populatedBooking = {
        ...mockBooking,
        ride: {
          _id: 'ride1',
          departure: 'Tana',
          destination: 'Antsirabe',
          date: new Date(),
          price: 10,
          driver: {
            _id: 'driver1',
            firstName: 'Alice',
            lastName: 'Martin',
            rating: 4.8,
            ratingCount: 5,
          },
        },
      };
      const passengerChain = createMockModel([populatedBooking]);
      bookingModel.find.mockReturnValueOnce(passengerChain);

      const driverRidesChain = createMockModel([]);
      rideModel.find.mockReturnValue(driverRidesChain);

      const driverBookingsChain = createMockModel([]);
      bookingModel.find.mockReturnValueOnce(driverBookingsChain);

      const result = await service.getUserBookings('user2');
      expect(result.asPassenger).toHaveLength(1);
      expect(result.asPassenger[0].ride).toHaveProperty('departure', 'Tana');
    });

    it('should return empty arrays when user has no bookings', async () => {
      const passengerChain = createMockModel([]);
      bookingModel.find.mockReturnValueOnce(passengerChain);

      const driverRidesChain = createMockModel([]);
      rideModel.find.mockReturnValue(driverRidesChain);

      const driverBookingsChain = createMockModel([]);
      bookingModel.find.mockReturnValueOnce(driverBookingsChain);

      const result = await service.getUserBookings('user_no_bookings');
      expect(result.asPassenger).toHaveLength(0);
      expect(result.asDriver).toHaveLength(0);
    });

    it('should return asDriver bookings when user is a driver', async () => {
      const driverBooking = {
        _id: 'booking2',
        ride: {
          _id: 'ride1',
          departure: 'Tana',
          destination: 'Antsirabe',
          date: new Date(),
          price: 10,
        },
        user: { _id: 'passenger1', firstName: 'Bob', lastName: 'Doe', rating: 4.0, ratingCount: 3 },
        seats: 1,
        status: 'confirmed',
      };

      const passengerChain = createMockModel([]);
      bookingModel.find.mockReturnValueOnce(passengerChain);

      const driverRidesChain = createMockModel([{ _id: 'ride1' }]);
      rideModel.find.mockReturnValue(driverRidesChain);

      const driverBookingsChain = createMockModel([driverBooking]);
      bookingModel.find.mockReturnValueOnce(driverBookingsChain);

      const result = await service.getUserBookings('driver1');
      expect(result.asDriver).toHaveLength(1);
      expect(result.asDriver[0].user).toHaveProperty('firstName', 'Bob');
    });
  });
});
