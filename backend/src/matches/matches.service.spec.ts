import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { MatchesService } from './matches.service';
import { FindMatchesDto } from './dto/find-matches.dto';

const createFindChain = (data: unknown[]) => {
  const chain: Record<string, jest.Mock> = {
    populate: jest.fn(),
    sort: jest.fn(),
  };
  chain.populate.mockReturnValue(chain);
  chain.sort.mockReturnValue(chain);
  Object.defineProperty(chain, 'then', {
    value: (resolve: (value: unknown) => void) => Promise.resolve(data).then(resolve),
  });
  return chain;
};

const mockRideModel = {
  find: jest.fn(),
  countDocuments: jest.fn(),
};

describe('MatchesService', () => {
  let service: MatchesService;

  const baseQuery: FindMatchesDto = {
    departureLatitude: 0,
    departureLongitude: 0,
    destinationLatitude: 0,
    destinationLongitude: 1,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MatchesService, { provide: getModelToken('Ride'), useValue: mockRideModel }],
    }).compile();

    service = module.get<MatchesService>(MatchesService);
    jest.clearAllMocks();
  });

  describe('findMatches', () => {
    it('should return an empty array when no future rides are found', async () => {
      mockRideModel.find.mockReturnValue(createFindChain([]));

      const result = await service.findMatches(baseQuery, 'user1');

      expect(result).toEqual([]);
      expect(mockRideModel.countDocuments).not.toHaveBeenCalled();
    });

    it('should score and return a matching ride', async () => {
      const ride = {
        _id: 'ride1',
        departureLocation: { type: 'Point', coordinates: [0, 0] },
        destinationLocation: { type: 'Point', coordinates: [0, 1] },
        driver: { rating: 4 },
      };
      mockRideModel.find.mockReturnValue(createFindChain([ride]));
      mockRideModel.countDocuments.mockResolvedValue(3);

      const result = await service.findMatches(baseQuery, 'user1');

      expect(result).toHaveLength(1);
      expect(result[0].ride).toBe(ride);
      expect(result[0].proximityScore).toBe(100);
      expect(result[0].frequencyScore).toBe(30);
      expect(result[0].driverRating).toBe(4);
      expect(result[0].score).toBeCloseTo(67);
    });

    it('should exclude rides outside the proximity threshold', async () => {
      const farRide = {
        _id: 'ride-far',
        departureLocation: { type: 'Point', coordinates: [60, 60] },
        destinationLocation: { type: 'Point', coordinates: [0, 1] },
        driver: { rating: 5 },
      };
      mockRideModel.find.mockReturnValue(createFindChain([farRide]));

      const result = await service.findMatches(baseQuery, 'user1');

      expect(result).toEqual([]);
      expect(mockRideModel.countDocuments).not.toHaveBeenCalled();
    });

    it('should default driver rating to 0 when the driver has no rating', async () => {
      const ride = {
        _id: 'ride1',
        departureLocation: { type: 'Point', coordinates: [0, 0] },
        destinationLocation: { type: 'Point', coordinates: [0, 1] },
        driver: {},
      };
      mockRideModel.find.mockReturnValue(createFindChain([ride]));
      mockRideModel.countDocuments.mockResolvedValue(0);

      const result = await service.findMatches(baseQuery, 'user1');

      expect(result[0].driverRating).toBe(0);
      expect(result[0].score).toBeCloseTo(50);
    });

    it('should sort matches by score descending and respect maxResults', async () => {
      const rideLow = {
        _id: 'ride-low',
        departureLocation: { type: 'Point', coordinates: [0, 0] },
        destinationLocation: { type: 'Point', coordinates: [0, 1] },
        driver: { rating: 1 },
      };
      const rideHigh = {
        _id: 'ride-high',
        departureLocation: { type: 'Point', coordinates: [0, 0] },
        destinationLocation: { type: 'Point', coordinates: [0, 1] },
        driver: { rating: 5 },
      };
      mockRideModel.find.mockReturnValue(createFindChain([rideLow, rideHigh]));
      mockRideModel.countDocuments.mockResolvedValue(0);

      const result = await service.findMatches({ ...baseQuery, maxResults: 1 }, 'user1');

      expect(result).toHaveLength(1);
      expect(result[0].ride).toBe(rideHigh);
    });
  });
});
