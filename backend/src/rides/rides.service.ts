import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RideDocument, BookingDocument, PaginatedResult } from './interfaces/ride.interface';
import { UserDocument } from '../users/interfaces/user.interface';
import { CreateRideDto } from './dto/create-ride.dto';
import { UpdateRideDto } from './dto/update-ride.dto';
import { SearchRideDto } from './dto/search-ride.dto';
import { BookRideDto } from './dto/book-ride.dto';
import { PushService } from '../notifications/push.service';

@Injectable()
export class RidesService {
  private readonly logger = new Logger(RidesService.name);

  constructor(
    @InjectModel('Ride') private readonly rideModel: Model<RideDocument>,
    @InjectModel('Booking') private readonly bookingModel: Model<BookingDocument>,
    @InjectModel('User') private readonly userModel: Model<UserDocument>,
    private readonly pushService: PushService,
  ) {}

  // ─── CRUD ────────────────────────────────────────────

  async createRide(
    userId: string,
    dto: CreateRideDto,
  ): Promise<RideDocument & { availableSeats: number }> {
    const rideData: Record<string, unknown> = {
      driver: userId,
      departure: dto.departure,
      destination: dto.destination,
      date: new Date(dto.date),
      time: dto.time,
      totalSeats: dto.availableSeats,
      price: dto.price,
      description: dto.description,
      isImmediate: dto.isImmediate || false,
      approvalMode: dto.approvalMode || 'automatic',
    };

    if (dto.departureCoordinates?.length === 2) {
      rideData.departureLocation = {
        type: 'Point',
        coordinates: dto.departureCoordinates,
      };
    }

    if (dto.destinationCoordinates?.length === 2) {
      rideData.destinationLocation = {
        type: 'Point',
        coordinates: dto.destinationCoordinates,
      };
    }

    if (dto.isImmediate) {
      rideData.expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);
    }

    const ride = await this.rideModel.create(rideData);

    await this.userModel.findByIdAndUpdate(userId, {
      $push: { ridesOffered: ride._id },
      $set: { isDriver: true },
    });

    this.logger.log(
      `Ride created: ${ride._id} by ${userId} (${dto.departure} → ${dto.destination})`,
    );
    return this.enrichWithAvailableSeats(ride);
  }

  async findAll(page = 1, limit = 20): Promise<PaginatedResult<RideDocument>> {
    const skip = (page - 1) * limit;

    const rides = await this.rideModel
      .find({ status: { $ne: 'cancelled' } })
      .populate('driver', 'firstName lastName rating')
      .sort({ createdAt: -1 });

    const data = await Promise.all(rides.map((ride) => this.enrichWithAvailableSeats(ride)));
    const availableData = data.filter((ride) => !this.isRideExpired(ride));

    return {
      data: availableData.slice(skip, skip + limit),
      meta: {
        total: availableData.length,
        page,
        limit,
        totalPages: Math.ceil(availableData.length / limit),
      },
    };
  }

  async findById(id: string) {
    const ride = await this.rideModel
      .findById(id)
      .populate('driver', 'firstName lastName rating photo');

    if (!ride) {
      throw new NotFoundException('Ride not found');
    }

    const enriched = await this.enrichWithAvailableSeats(ride);

    const bookings = await this.bookingModel
      .find({ ride: id, status: { $ne: 'cancelled' } })
      .populate('user', 'firstName lastName rating');

    enriched.bookings = bookings;
    return enriched;
  }

  async searchRides(
    dto: SearchRideDto,
    page = 1,
    limit = 20,
    userId?: string,
  ): Promise<PaginatedResult<RideDocument>> {
    const query: Record<string, unknown> = {
      status: { $ne: 'cancelled' },
      $or: [{ isImmediate: false }, { isImmediate: true, expiresAt: { $gt: new Date() } }],
    };

    // Exclude rides from drivers the user has blocked, and rides where user is blocked by driver
    if (userId) {
      const currentUser = await this.userModel.findById(userId).select('blockedUsers');
      if (currentUser?.blockedUsers?.length) {
        query.driver = { $nin: currentUser.blockedUsers };
      }

      // Also exclude rides where the driver has blocked the current user
      const driversWhoBlockedUser = await this.userModel
        .find({ blockedUsers: userId })
        .select('_id');
      if (driversWhoBlockedUser.length) {
        const blockedByDriverIds = driversWhoBlockedUser.map((u) => u._id);
        if (query.driver) {
          (query.driver as Record<string, unknown>)['$nin'] = [
            ...(((query.driver as Record<string, unknown>)['$nin'] as unknown[]) || []),
            ...blockedByDriverIds,
          ];
        } else {
          query.driver = { $nin: blockedByDriverIds };
        }
      }
    }

    if (dto.lat != null && dto.lng != null) {
      const radiusInMeters = (dto.radius || 10) * 1000;
      query.departureLocation = {
        $near: {
          $geometry: { type: 'Point', coordinates: [dto.lng, dto.lat] },
          $maxDistance: radiusInMeters,
        },
      };
    }

    if (dto.departure) {
      query.departure = { $regex: dto.departure, $options: 'i' };
    }
    if (dto.destination) {
      query.destination = { $regex: dto.destination, $options: 'i' };
    }

    if (dto.date) {
      const start = new Date(dto.date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(dto.date);
      end.setHours(23, 59, 59, 999);
      query.date = { $gte: start, $lte: end };
    }

    const skip = (page - 1) * limit;

    const rides = await this.rideModel
      .find(query)
      .populate('driver', 'firstName lastName rating')
      .sort({ isImmediate: -1, date: 1 });

    const enriched = await Promise.all(rides.map((ride) => this.enrichWithAvailableSeats(ride)));
    const data = enriched.filter((ride) => ride.availableSeats > 0 && !this.isRideExpired(ride));
    const paginatedData = data.slice(skip, skip + limit);

    return {
      data: paginatedData,
      meta: { total: data.length, page, limit, totalPages: Math.ceil(data.length / limit) },
    };
  }

  async updateRide(id: string, userId: string, dto: UpdateRideDto) {
    const ride = await this.rideModel.findById(id);
    if (!ride) {
      throw new NotFoundException('Ride not found');
    }

    if (ride.driver.toString() !== userId.toString()) {
      throw new ForbiddenException('You can only update your own rides');
    }

    if (['completed', 'cancelled'].includes(ride.status)) {
      throw new BadRequestException('Cannot update a completed or cancelled ride');
    }

    const updateData: Record<string, unknown> = {};

    if (dto.departure != null) updateData.departure = dto.departure;
    if (dto.destination != null) updateData.destination = dto.destination;
    if (dto.date != null) updateData.date = dto.date;
    if (dto.time != null) updateData.time = dto.time;
    if (dto.price != null) updateData.price = dto.price;
    if (dto.description != null) updateData.description = dto.description;
    if (dto.isImmediate != null) updateData.isImmediate = dto.isImmediate;

    if (dto.availableSeats != null) {
      updateData.totalSeats = dto.availableSeats;
    }

    if (dto.departureCoordinates?.length === 2) {
      updateData.departureLocation = {
        type: 'Point',
        coordinates: dto.departureCoordinates,
      };
    }

    if (dto.destinationCoordinates?.length === 2) {
      updateData.destinationLocation = {
        type: 'Point',
        coordinates: dto.destinationCoordinates,
      };
    }

    const updated = await this.rideModel
      .findByIdAndUpdate(id, { $set: updateData }, { new: true })
      .populate('driver', 'firstName lastName rating');

    this.logger.log(`Ride updated: ${id} by ${userId}`);
    return this.enrichWithAvailableSeats(updated!);
  }

  async deleteRide(id: string, userId: string): Promise<{ message: string }> {
    const ride = await this.rideModel.findById(id);
    if (!ride) {
      throw new NotFoundException('Ride not found');
    }

    if (ride.driver.toString() !== userId.toString()) {
      throw new ForbiddenException('You can only delete your own rides');
    }

    ride.status = 'cancelled';
    await ride.save();

    await this.bookingModel.updateMany(
      { ride: id, status: { $ne: 'cancelled' } },
      { $set: { status: 'cancelled' } },
    );

    this.logger.log(`Ride cancelled: ${id} by ${userId}`);
    return { message: 'Ride cancelled successfully' };
  }

  // ─── BOOKING ─────────────────────────────────────────

  async bookRide(rideId: string, userId: string, dto: BookRideDto): Promise<BookingDocument> {
    const ride = await this.rideModel.findById(rideId);
    if (!ride) {
      throw new NotFoundException('Ride not found');
    }

    if (ride.driver.toString() === userId.toString()) {
      throw new ForbiddenException('You cannot book your own ride');
    }

    // Check if passenger blocked the driver or driver blocked the passenger
    const passenger = await this.userModel.findById(userId).select('blockedUsers');
    const driver = await this.userModel.findById(ride.driver).select('blockedUsers');

    const passengerBlockedDriver = passenger?.blockedUsers?.some(
      (id) => id.toString() === ride.driver.toString(),
    );
    const driverBlockedPassenger = driver?.blockedUsers?.some(
      (id) => id.toString() === userId.toString(),
    );

    if (passengerBlockedDriver || driverBlockedPassenger) {
      throw new ForbiddenException('Vous ne pouvez pas réserver ce trajet');
    }

    if (ride.status === 'cancelled') {
      throw new BadRequestException('This ride has been cancelled');
    }

    if (this.isRideExpired(ride)) {
      throw new BadRequestException('This ride has expired');
    }

    const enriched = await this.enrichWithAvailableSeats(ride);
    if (enriched.availableSeats < dto.seats) {
      throw new BadRequestException(`Only ${enriched.availableSeats} seat(s) available`);
    }

    const existing = await this.bookingModel.findOne({
      ride: rideId,
      user: userId,
      status: { $ne: 'cancelled' },
    });
    if (existing) {
      throw new ConflictException('You have already booked this ride');
    }

    const bookingStatus = (ride as any).approvalMode === 'manual' ? 'pending' : 'confirmed';

    const booking = await this.bookingModel.create({
      ride: rideId,
      user: userId,
      seats: dto.seats,
      status: bookingStatus,
    });

    await this.userModel.findByIdAndUpdate(userId, {
      $addToSet: { ridesTaken: rideId },
    });

    this.logger.log(
      `Booking created: ${userId} → ride ${rideId} (${dto.seats} seat(s), status: ${bookingStatus})`,
    );

    this.notifyUser(
      ride.driver.toString(),
      'Nouvelle réservation',
      `${dto.seats} place(s) réservée(s) sur votre trajet ${ride.departure} → ${ride.destination}`,
      { type: 'booking', rideId },
    ).catch((error) => this.logger.warn(`Failed to send push notification: ${(error as Error).message}`));

    return booking;
  }

  async approveBooking(
    rideId: string,
    bookingId: string,
    driverId: string,
  ): Promise<BookingDocument> {
    const ride = await this.rideModel.findById(rideId);
    if (!ride) throw new NotFoundException('Ride not found');
    if (ride.driver.toString() !== driverId.toString()) {
      throw new ForbiddenException('Only the driver can approve bookings');
    }

    const booking = await this.bookingModel.findOne({ _id: bookingId, ride: rideId });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status !== 'pending') {
      throw new BadRequestException('Only pending bookings can be approved');
    }

    booking.status = 'confirmed';
    await booking.save();

    this.logger.log(`Booking approved: ${bookingId} on ride ${rideId} by driver ${driverId}`);

    this.notifyUser(
      booking.user.toString(),
      'Réservation confirmée',
      `Votre réservation pour le trajet ${ride.departure} → ${ride.destination} a été confirmée`,
      { type: 'booking', rideId },
    ).catch((error) => this.logger.warn(`Failed to send push notification: ${(error as Error).message}`));

    return booking;
  }

  async rejectBooking(
    rideId: string,
    bookingId: string,
    driverId: string,
  ): Promise<BookingDocument> {
    const ride = await this.rideModel.findById(rideId);
    if (!ride) throw new NotFoundException('Ride not found');
    if (ride.driver.toString() !== driverId.toString()) {
      throw new ForbiddenException('Only the driver can reject bookings');
    }

    const booking = await this.bookingModel.findOne({ _id: bookingId, ride: rideId });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status !== 'pending') {
      throw new BadRequestException('Only pending bookings can be rejected');
    }

    booking.status = 'cancelled';
    await booking.save();

    this.logger.log(`Booking rejected: ${bookingId} on ride ${rideId} by driver ${driverId}`);

    this.notifyUser(
      booking.user.toString(),
      'Réservation refusée',
      `Votre réservation pour le trajet ${ride.departure} → ${ride.destination} a été refusée`,
      { type: 'booking', rideId },
    ).catch((error) => this.logger.warn(`Failed to send push notification: ${(error as Error).message}`));

    return booking;
  }

  async completeRide(rideId: string, userId: string): Promise<{ message: string }> {
    const ride = await this.rideModel.findById(rideId);
    if (!ride) throw new NotFoundException('Ride not found');
    if (ride.driver.toString() !== userId.toString())
      throw new ForbiddenException('Only the driver can complete this ride');
    if (['completed', 'cancelled'].includes(ride.status)) {
      throw new BadRequestException(`Ride is already ${ride.status}`);
    }
    ride.status = 'completed';
    await ride.save();
    this.logger.log(`Ride completed: ${rideId} by driver ${userId}`);
    return { message: 'Ride completed successfully' };
  }

  async cancelBooking(rideId: string, userId: string): Promise<{ message: string }> {
    const booking = await this.bookingModel.findOne({
      ride: rideId,
      user: userId,
      status: { $ne: 'cancelled' },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    booking.status = 'cancelled';
    await booking.save();

    this.logger.log(`Booking cancelled: ${userId} → ride ${rideId}`);
    return { message: 'Booking cancelled successfully' };
  }

  // ─── PASSENGERS ──────────────────────────────────────

  async getChatAccess(
    rideId: string,
    userId: string,
  ): Promise<{ allowed: boolean; partnerId?: string; partnerName?: string }> {
    const ride = await this.rideModel.findById(rideId).populate('driver', 'firstName lastName');
    if (!ride) throw new NotFoundException('Ride not found');

    if (ride.status === 'completed') return { allowed: false };

    const driver = ride.driver as any;
    const isDriver = driver._id.toString() === userId.toString();

    if (isDriver) {
      const booking = await this.bookingModel
        .findOne({ ride: rideId, status: 'confirmed' })
        .populate('user', 'firstName lastName');
      if (!booking) return { allowed: false };
      const passenger = (booking as any).user;
      return {
        allowed: true,
        partnerId: passenger._id.toString(),
        partnerName: `${passenger.firstName} ${passenger.lastName}`,
      };
    }

    const booking = await this.bookingModel.findOne({
      ride: rideId,
      user: userId,
      status: 'confirmed',
    });
    if (!booking) return { allowed: false };

    return {
      allowed: true,
      partnerId: driver._id.toString(),
      partnerName: `${driver.firstName} ${driver.lastName}`,
    };
  }

  async getRidePassengers(rideId: string) {
    const ride = await this.rideModel.findById(rideId);
    if (!ride) {
      throw new NotFoundException('Ride not found');
    }

    const bookings = await this.bookingModel
      .find({ ride: rideId, status: 'confirmed' })
      .populate('user', 'firstName lastName photo _id');

    this.logger.log(`Fetched passengers for ride ${rideId}`);
    return bookings.map((b) => ({
      ...b.user.toObject(),
      paymentStatus: b.paymentStatus,
    }));
  }

  // ─── HELPER ──────────────────────────────────────────

  private async notifyUser(
    userId: string,
    title: string,
    body: string,
    data?: Record<string, unknown>,
  ): Promise<void> {
    const user = await this.userModel.findById(userId).select('pushTokens');
    if (!user?.pushTokens?.length) {
      return;
    }
    await this.pushService.sendToTokens(user.pushTokens, title, body, data);
  }

  private isRideExpired(ride: RideDocument) {
    const rideDateTime = new Date(ride.date);
    const [hours, minutes] = ride.time.split(':').map(Number);
    rideDateTime.setHours(hours, minutes, 0, 0);

    const now = new Date();
    return rideDateTime.getTime() <= now.getTime();
  }

  private async enrichWithAvailableSeats(ride: RideDocument) {
    const result = await this.bookingModel.aggregate([
      { $match: { ride: ride._id, status: { $ne: 'cancelled' } } },
      { $group: { _id: null, totalBooked: { $sum: '$seats' } } },
    ]);
    const totalBooked = result[0]?.totalBooked || 0;

    const rideObj = ride.toObject();
    return {
      ...rideObj,
      availableSeats: rideObj.totalSeats - totalBooked,
    };
  }
}
