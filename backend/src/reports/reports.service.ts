import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ReportDocument } from './interfaces/report.interface';
import { UserDocument } from '../users/interfaces/user.interface';
import { CreateReportDto } from './dto/create-report.dto';

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    @InjectModel('Report') private readonly reportModel: Model<ReportDocument>,
    @InjectModel('User') private readonly userModel: Model<UserDocument>,
    @InjectModel('Ride') private readonly rideModel: Model<any>,
    @InjectModel('Booking') private readonly bookingModel: Model<any>,
  ) {}

  async reportUser(
    reporterId: string,
    reportedId: string,
    dto: CreateReportDto,
  ): Promise<ReportDocument> {
    if (reporterId.toString() === reportedId.toString()) {
      throw new BadRequestException('Vous ne pouvez pas vous signaler vous-même');
    }

    const reportedUser = await this.userModel.findById(reportedId);
    if (!reportedUser) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    // Vérifier qu'ils ont eu un trajet en commun
    const hasSharedRide = await this.hasSharedRide(reporterId, reportedId);
    if (!hasSharedRide) {
      throw new BadRequestException(
        'Vous ne pouvez signaler que des utilisateurs avec qui vous avez voyagé',
      );
    }

    const existing = await this.reportModel.findOne({
      reporter: reporterId,
      reported: reportedId,
    });
    if (existing) {
      throw new ConflictException('Vous avez déjà signalé cet utilisateur');
    }

    const report = await this.reportModel.create({
      reporter: reporterId,
      reported: reportedId,
      reason: dto.reason,
      description: dto.description,
    });

    this.logger.log(`Report created: ${reporterId} → ${reportedId} (reason: ${dto.reason})`);
    return report;
  }

  private async hasSharedRide(userAId: string, userBId: string): Promise<boolean> {
    // Cas 1: userA est passager, userB est conducteur
    const ridesAsDriver = await this.rideModel.find({ driver: userBId }).select('_id');
    const rideIds = ridesAsDriver.map((r: any) => r._id);
    const bookingAsPassenger = await this.bookingModel.findOne({
      ride: { $in: rideIds },
      user: userAId,
      status: 'confirmed',
    });
    if (bookingAsPassenger) return true;

    // Cas 2: userA est conducteur, userB est passager
    const ridesAsDriverA = await this.rideModel.find({ driver: userAId }).select('_id');
    const rideIdsA = ridesAsDriverA.map((r: any) => r._id);
    const bookingAsPassengerB = await this.bookingModel.findOne({
      ride: { $in: rideIdsA },
      user: userBId,
      status: 'confirmed',
    });
    if (bookingAsPassengerB) return true;

    return false;
  }

  async blockUser(blockerId: string, blockedId: string): Promise<{ message: string }> {
    if (blockerId.toString() === blockedId.toString()) {
      throw new BadRequestException('Vous ne pouvez pas vous bloquer vous-même');
    }

    const blockedUser = await this.userModel.findById(blockedId);
    if (!blockedUser) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    const hasSharedRide = await this.hasSharedRide(blockerId, blockedId);
    if (!hasSharedRide) {
      throw new BadRequestException(
        'Vous ne pouvez bloquer que des utilisateurs avec qui vous avez voyagé',
      );
    }

    const blocker = await this.userModel.findById(blockerId);
    if (!blocker) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    const alreadyBlocked = blocker.blockedUsers?.some((id) => id.toString() === blockedId);
    if (alreadyBlocked) {
      throw new ConflictException('Cet utilisateur est déjà bloqué');
    }

    await this.userModel.findByIdAndUpdate(blockerId, {
      $addToSet: { blockedUsers: blockedId },
    });

    this.logger.log(`User blocked: ${blockerId} → ${blockedId}`);
    return { message: 'Utilisateur bloqué avec succès' };
  }

  async unblockUser(blockerId: string, blockedId: string): Promise<{ message: string }> {
    const blocker = await this.userModel.findById(blockerId);
    if (!blocker) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    await this.userModel.findByIdAndUpdate(blockerId, {
      $pull: { blockedUsers: blockedId },
    });

    this.logger.log(`User unblocked: ${blockerId} → ${blockedId}`);
    return { message: 'Utilisateur débloqué avec succès' };
  }

  async getBlockedUsers(userId: string): Promise<UserDocument[]> {
    const user = await this.userModel
      .findById(userId)
      .populate('blockedUsers', 'firstName lastName photo');

    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    this.logger.log(`Fetching blocked users for: ${userId}`);
    return (user.blockedUsers as unknown as UserDocument[]) || [];
  }
}
