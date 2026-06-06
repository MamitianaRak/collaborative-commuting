import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { Types } from 'mongoose';
import { ReportReason } from './dto/create-report.dto';

const mockReporterId = new Types.ObjectId();
const mockReportedId = new Types.ObjectId();
const mockBlockerId = new Types.ObjectId();
const mockBlockedId = new Types.ObjectId();

const mockUser = (id: Types.ObjectId, blockedUsers: Types.ObjectId[] = []) => ({
  _id: id,
  firstName: 'Jean',
  lastName: 'Dupont',
  blockedUsers,
});

const mockReport = {
  _id: new Types.ObjectId(),
  reporter: mockReporterId,
  reported: mockReportedId,
  reason: ReportReason.FRAUD,
  status: 'pending',
};

const mockReportModel = {
  create: jest.fn(),
  findOne: jest.fn(),
};

const mockUserModel = {
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
};

const mockRideModel = {
  find: jest.fn().mockReturnValue({ select: jest.fn().mockResolvedValue([{ _id: new Types.ObjectId() }]) }),
};

const mockBookingModel = {
  findOne: jest.fn(),
};

describe('ReportsService', () => {
  let service: ReportsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportsService,
        { provide: getModelToken('Report'), useValue: mockReportModel },
        { provide: getModelToken('User'), useValue: mockUserModel },
        { provide: getModelToken('Ride'), useValue: mockRideModel },
        { provide: getModelToken('Booking'), useValue: mockBookingModel },
      ],
    }).compile();

    service = module.get<ReportsService>(ReportsService);
    jest.clearAllMocks();

    // Par défaut: trajet commun existe
    mockRideModel.find.mockReturnValue({
      select: jest.fn().mockResolvedValue([{ _id: new Types.ObjectId() }]),
    });
    mockBookingModel.findOne.mockResolvedValue({ _id: new Types.ObjectId() });
  });

  // ─── reportUser ──────────────────────────────────────

  describe('reportUser', () => {
    it('should create a report successfully', async () => {
      mockUserModel.findById.mockResolvedValue(mockUser(mockReportedId));
      mockReportModel.findOne.mockResolvedValue(null);
      mockReportModel.create.mockResolvedValue(mockReport);

      const result = await service.reportUser(
        mockReporterId.toString(),
        mockReportedId.toString(),
        { reason: ReportReason.FRAUD },
      );

      expect(mockReportModel.create).toHaveBeenCalledWith(
        expect.objectContaining({
          reporter: mockReporterId.toString(),
          reported: mockReportedId.toString(),
          reason: ReportReason.FRAUD,
        }),
      );
      expect(result.reason).toBe(ReportReason.FRAUD);
    });

    it('should throw BadRequestException when reporting self', async () => {
      const selfId = mockReporterId.toString();

      await expect(
        service.reportUser(selfId, selfId, { reason: ReportReason.OTHER }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when no shared ride', async () => {
      mockUserModel.findById.mockResolvedValue(mockUser(mockReportedId));
      mockRideModel.find.mockReturnValue({ select: jest.fn().mockResolvedValue([]) });
      mockBookingModel.findOne.mockResolvedValue(null);

      await expect(
        service.reportUser(
          mockReporterId.toString(),
          mockReportedId.toString(),
          { reason: ReportReason.NO_SHOW },
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when reported user does not exist', async () => {
      mockUserModel.findById.mockResolvedValue(null);

      await expect(
        service.reportUser(
          mockReporterId.toString(),
          mockReportedId.toString(),
          { reason: ReportReason.NO_SHOW },
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when user was already reported', async () => {
      mockUserModel.findById.mockResolvedValue(mockUser(mockReportedId));
      mockReportModel.findOne.mockResolvedValue(mockReport);

      await expect(
        service.reportUser(
          mockReporterId.toString(),
          mockReportedId.toString(),
          { reason: ReportReason.FRAUD },
        ),
      ).rejects.toThrow(ConflictException);
    });
  });

  // ─── blockUser ───────────────────────────────────────

  describe('blockUser', () => {
    it('should block a user successfully', async () => {
      mockUserModel.findById
        .mockResolvedValueOnce(mockUser(mockBlockedId))
        .mockResolvedValueOnce(mockUser(mockBlockerId, []));
      mockUserModel.findByIdAndUpdate.mockResolvedValue(true);

      const result = await service.blockUser(
        mockBlockerId.toString(),
        mockBlockedId.toString(),
      );

      expect(mockUserModel.findByIdAndUpdate).toHaveBeenCalledWith(
        mockBlockerId.toString(),
        { $addToSet: { blockedUsers: mockBlockedId.toString() } },
      );
      expect(result.message).toBeDefined();
    });

    it('should throw BadRequestException when blocking self', async () => {
      const selfId = mockBlockerId.toString();

      await expect(service.blockUser(selfId, selfId)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when no shared ride', async () => {
      mockUserModel.findById.mockResolvedValueOnce(mockUser(mockBlockedId));
      mockRideModel.find.mockReturnValue({ select: jest.fn().mockResolvedValue([]) });
      mockBookingModel.findOne.mockResolvedValue(null);

      await expect(
        service.blockUser(mockBlockerId.toString(), mockBlockedId.toString()),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw ConflictException when user is already blocked', async () => {
      mockUserModel.findById
        .mockResolvedValueOnce(mockUser(mockBlockedId))
        .mockResolvedValueOnce(
          mockUser(mockBlockerId, [mockBlockedId]),
        );

      await expect(
        service.blockUser(mockBlockerId.toString(), mockBlockedId.toString()),
      ).rejects.toThrow(ConflictException);
    });
  });

  // ─── unblockUser ─────────────────────────────────────

  describe('unblockUser', () => {
    it('should unblock a user successfully', async () => {
      mockUserModel.findById.mockResolvedValue(
        mockUser(mockBlockerId, [mockBlockedId]),
      );
      mockUserModel.findByIdAndUpdate.mockResolvedValue(true);

      const result = await service.unblockUser(
        mockBlockerId.toString(),
        mockBlockedId.toString(),
      );

      expect(mockUserModel.findByIdAndUpdate).toHaveBeenCalledWith(
        mockBlockerId.toString(),
        { $pull: { blockedUsers: mockBlockedId.toString() } },
      );
      expect(result.message).toBeDefined();
    });
  });

  // ─── getBlockedUsers ─────────────────────────────────

  describe('getBlockedUsers', () => {
    it('should return list of blocked users', async () => {
      const populateMock = jest.fn().mockResolvedValue({
        ...mockUser(mockBlockerId, [mockBlockedId]),
        blockedUsers: [mockUser(mockBlockedId)],
      });
      mockUserModel.findById.mockReturnValue({ populate: populateMock });

      const result = await service.getBlockedUsers(mockBlockerId.toString());

      expect(populateMock).toHaveBeenCalledWith('blockedUsers', 'firstName lastName photo');
      expect(result).toHaveLength(1);
    });

    it('should throw NotFoundException if user does not exist', async () => {
      const populateMock = jest.fn().mockResolvedValue(null);
      mockUserModel.findById.mockReturnValue({ populate: populateMock });

      await expect(service.getBlockedUsers(mockBlockerId.toString())).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
