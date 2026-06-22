import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Model } from 'mongoose';
import { RideSubscriptionDocument, RideDocument } from './interfaces/ride.interface';
import { CreateRideSubscriptionDto } from './dto/create-ride-subscription.dto';
import { UpdateRideSubscriptionDto } from './dto/update-ride-subscription.dto';

const GENERATION_WINDOW_DAYS = 14;

@Injectable()
export class RideSubscriptionsService {
  private readonly logger = new Logger(RideSubscriptionsService.name);

  constructor(
    @InjectModel('RideSubscription')
    private readonly subscriptionModel: Model<RideSubscriptionDocument>,
    @InjectModel('Ride') private readonly rideModel: Model<RideDocument>,
  ) {}

  async create(
    userId: string,
    dto: CreateRideSubscriptionDto,
  ): Promise<RideSubscriptionDocument> {
    const subscriptionData: Record<string, unknown> = {
      driver: userId,
      departure: dto.departure,
      destination: dto.destination,
      daysOfWeek: [...new Set(dto.daysOfWeek)],
      time: dto.time,
      totalSeats: dto.availableSeats,
      price: dto.price,
      description: dto.description,
      approvalMode: dto.approvalMode || 'automatic',
      startDate: dto.startDate ? new Date(dto.startDate) : new Date(),
      endDate: dto.endDate ? new Date(dto.endDate) : undefined,
    };

    if (dto.departureCoordinates?.length === 2) {
      subscriptionData.departureLocation = {
        type: 'Point',
        coordinates: dto.departureCoordinates,
      };
    }

    if (dto.destinationCoordinates?.length === 2) {
      subscriptionData.destinationLocation = {
        type: 'Point',
        coordinates: dto.destinationCoordinates,
      };
    }

    const subscription = await this.subscriptionModel.create(subscriptionData);

    this.logger.log(
      `Ride subscription created: ${subscription._id} by ${userId} (${dto.departure} → ${dto.destination})`,
    );

    await this.generateRidesForSubscription(subscription);
    return subscription;
  }

  async findAllForUser(userId: string): Promise<RideSubscriptionDocument[]> {
    return this.subscriptionModel.find({ driver: userId }).sort({ createdAt: -1 });
  }

  async findById(id: string, userId: string): Promise<RideSubscriptionDocument> {
    const subscription = await this.subscriptionModel.findById(id);
    if (!subscription) {
      throw new NotFoundException('Ride subscription not found');
    }
    if (subscription.driver.toString() !== userId.toString()) {
      throw new ForbiddenException('You can only access your own subscriptions');
    }
    return subscription;
  }

  async update(
    id: string,
    userId: string,
    dto: UpdateRideSubscriptionDto,
  ): Promise<RideSubscriptionDocument> {
    const subscription = await this.findById(id, userId);

    if (dto.departure != null) subscription.departure = dto.departure;
    if (dto.destination != null) subscription.destination = dto.destination;
    if (dto.daysOfWeek != null) subscription.daysOfWeek = [...new Set(dto.daysOfWeek)];
    if (dto.time != null) subscription.time = dto.time;
    if (dto.availableSeats != null) subscription.totalSeats = dto.availableSeats;
    if (dto.price != null) subscription.price = dto.price;
    if (dto.description != null) subscription.description = dto.description;
    if (dto.active != null) subscription.active = dto.active;
    if (dto.endDate != null) subscription.endDate = new Date(dto.endDate);

    if (dto.departureCoordinates?.length === 2) {
      subscription.departureLocation = {
        type: 'Point',
        coordinates: dto.departureCoordinates,
      };
    }

    if (dto.destinationCoordinates?.length === 2) {
      subscription.destinationLocation = {
        type: 'Point',
        coordinates: dto.destinationCoordinates,
      };
    }

    await subscription.save();

    this.logger.log(`Ride subscription updated: ${id} by ${userId}`);

    if (subscription.active) {
      await this.generateRidesForSubscription(subscription);
    }

    return subscription;
  }

  async cancel(id: string, userId: string): Promise<{ message: string }> {
    const subscription = await this.findById(id, userId);

    subscription.active = false;
    await subscription.save();

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const cancelled = await this.rideModel.updateMany(
      {
        subscription: subscription._id,
        date: { $gte: todayStart },
        status: { $in: ['pending', 'confirmed'] },
      },
      { $set: { status: 'cancelled' } },
    );

    this.logger.log(
      `Ride subscription cancelled: ${id} by ${userId} (${cancelled.modifiedCount} future ride(s) cancelled)`,
    );
    return { message: 'Ride subscription cancelled successfully' };
  }

  // ─── GENERATION ──────────────────────────────────────

  @Cron(CronExpression.EVERY_DAY_AT_1AM)
  async generateUpcomingRides(): Promise<void> {
    const subscriptions = await this.subscriptionModel.find({
      active: true,
      $or: [{ endDate: { $exists: false } }, { endDate: { $gte: new Date() } }],
    });

    for (const subscription of subscriptions) {
      await this.generateRidesForSubscription(subscription);
    }

    this.logger.log(`Generated upcoming rides for ${subscriptions.length} active subscription(s)`);
  }

  private async generateRidesForSubscription(
    subscription: RideSubscriptionDocument,
  ): Promise<void> {
    if (!subscription.active) {
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let offset = 0; offset < GENERATION_WINDOW_DAYS; offset++) {
      const targetDate = new Date(today);
      targetDate.setDate(today.getDate() + offset);

      if (!subscription.daysOfWeek.includes(targetDate.getDay())) {
        continue;
      }

      const startDate = new Date(subscription.startDate);
      startDate.setHours(0, 0, 0, 0);
      if (targetDate < startDate) {
        continue;
      }

      if (subscription.endDate) {
        const endDate = new Date(subscription.endDate);
        endDate.setHours(0, 0, 0, 0);
        if (targetDate > endDate) {
          continue;
        }
      }

      const dayStart = new Date(targetDate);
      const dayEnd = new Date(targetDate);
      dayEnd.setHours(23, 59, 59, 999);

      const existing = await this.rideModel.findOne({
        subscription: subscription._id,
        date: { $gte: dayStart, $lte: dayEnd },
      });

      if (existing) {
        continue;
      }

      const rideData: Record<string, unknown> = {
        driver: subscription.driver,
        departure: subscription.departure,
        destination: subscription.destination,
        date: targetDate,
        time: subscription.time,
        totalSeats: subscription.totalSeats,
        price: subscription.price,
        description: subscription.description,
        approvalMode: subscription.approvalMode,
        isImmediate: false,
        subscription: subscription._id,
      };

      if (subscription.departureLocation) {
        rideData.departureLocation = subscription.departureLocation;
      }
      if (subscription.destinationLocation) {
        rideData.destinationLocation = subscription.destinationLocation;
      }

      await this.rideModel.create(rideData);
    }
  }
}
