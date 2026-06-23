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
import { RideRequestDocument } from './interfaces/ride-request.interface';
import { RideDocument, BookingDocument } from '../rides/interfaces/ride.interface';
import { UserDocument } from '../users/interfaces/user.interface';
import { CreateRideRequestDto } from './dto/create-ride-request.dto';

const TTL_MS = 10 * 60 * 1000; // 10 minutes

@Injectable()
export class RideRequestsService {
  private readonly logger = new Logger(RideRequestsService.name);

  constructor(
    @InjectModel('RideRequest')
    private readonly rideRequestModel: Model<RideRequestDocument>,
    @InjectModel('Ride') private readonly rideModel: Model<RideDocument>,
    @InjectModel('Booking') private readonly bookingModel: Model<BookingDocument>,
    @InjectModel('User') private readonly userModel: Model<UserDocument>,
  ) {}

  // ─── CREATE ──────────────────────────────────────────

  async create(passengerId: string, dto: CreateRideRequestDto): Promise<RideRequestDocument> {
    const depNorm = dto.departure.trim().toLowerCase();
    const destNorm = dto.destination.trim().toLowerCase();
    if (depNorm === destNorm) {
      throw new BadRequestException('Le départ et la destination doivent être différents');
    }

    const existing = await this.rideRequestModel.findOne({
      passenger: passengerId,
      status: 'pending',
    });
    if (existing) {
      throw new ConflictException('Vous avez déjà une demande de trajet en cours');
    }

    const data: Record<string, unknown> = {
      passenger: passengerId,
      departure: dto.departure,
      destination: dto.destination,
      pickupLocation: {
        type: 'Point',
        coordinates: dto.pickupCoordinates,
      },
      seats: dto.seats ?? 1,
      maxPrice: dto.maxPrice,
      status: 'pending',
      expiresAt: new Date(Date.now() + TTL_MS),
    };

    if (dto.destinationCoordinates?.length === 2) {
      data.destinationLocation = {
        type: 'Point',
        coordinates: dto.destinationCoordinates,
      };
    }

    const rideRequest = await this.rideRequestModel.create(data);
    this.logger.log(`RideRequest created: ${rideRequest._id} by passenger ${passengerId}`);
    return rideRequest;
  }

  // ─── GET STATUS ──────────────────────────────────────

  async getStatus(requestId: string, userId: string): Promise<RideRequestDocument> {
    const rideRequest = await this.rideRequestModel
      .findById(requestId)
      .populate('proposedBy', 'firstName lastName phone photo')
      .populate('acceptedBy', 'firstName lastName phone photo')
      .populate('ride');

    if (!rideRequest) {
      throw new NotFoundException('Demande de trajet introuvable');
    }

    if (rideRequest.passenger.toString() !== userId.toString()) {
      throw new ForbiddenException('Accès non autorisé à cette demande');
    }

    return rideRequest;
  }

  // ─── NEARBY ──────────────────────────────────────────

  async getNearby(
    driverId: string,
    lat: number,
    lng: number,
    radius = 10,
  ): Promise<RideRequestDocument[]> {
    const radiusMeters = radius * 1000;

    // Collect blocked user IDs in both directions
    const driver = await this.userModel.findById(driverId).select('blockedUsers');
    const blockedByDriver: string[] = (driver?.blockedUsers ?? []).map((id) => id.toString());

    const usersWhoBlockedDriver = await this.userModel
      .find({ blockedUsers: driverId })
      .select('_id');
    const blockedByOthers: string[] = usersWhoBlockedDriver.map((u) => u._id.toString());

    const allBlocked = [...new Set([...blockedByDriver, ...blockedByOthers])];

    const query: Record<string, unknown> = {
      status: 'pending',
      expiresAt: { $gt: new Date() },
      pickupLocation: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: radiusMeters,
        },
      },
    };

    if (allBlocked.length > 0) {
      query.passenger = { $nin: allBlocked };
    }

    const requests = await this.rideRequestModel
      .find(query)
      .populate('passenger', 'firstName lastName photo');

    // Exclude the driver's own requests
    return requests.filter((r) => r.passenger.toString() !== driverId.toString());
  }

  // ─── PROPOSE ─────────────────────────────────────────

  async propose(
    requestId: string,
    driverId: string,
    price: number,
    seats: number,
  ): Promise<RideRequestDocument> {
    const rideRequest = await this.rideRequestModel.findOneAndUpdate(
      { _id: requestId, status: 'pending' },
      {
        $set: {
          status: 'proposed',
          proposedBy: driverId,
          proposedPrice: price,
          proposedSeats: seats,
        },
      },
      { new: true },
    );

    if (!rideRequest) {
      throw new ConflictException("Cette demande n'est plus disponible");
    }

    this.logger.log(
      `RideRequest ${requestId} proposed by driver ${driverId} at ${price}€ for ${seats} seat(s)`,
    );
    return rideRequest;
  }

  // ─── CONFIRM ─────────────────────────────────────────

  async confirm(requestId: string, passengerId: string): Promise<RideRequestDocument> {
    const rideRequest = await this.rideRequestModel.findOneAndUpdate(
      { _id: requestId, passenger: passengerId, status: 'proposed' },
      { $set: { status: 'accepted' } },
      { new: true },
    );

    if (!rideRequest) {
      throw new NotFoundException('Aucune proposition trouvée pour cette demande');
    }

    rideRequest.acceptedBy = rideRequest.proposedBy;

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const ride = await this.rideModel.create({
      driver: rideRequest.proposedBy,
      departure: rideRequest.departure,
      destination: rideRequest.destination,
      departureLocation: rideRequest.pickupLocation,
      destinationLocation: rideRequest.destinationLocation,
      date: now,
      time: timeStr,
      totalSeats: rideRequest.proposedSeats,
      price: rideRequest.proposedPrice,
      isImmediate: true,
      status: 'confirmed',
    });

    const booking = await this.bookingModel.create({
      ride: ride._id,
      user: rideRequest.passenger,
      seats: rideRequest.proposedSeats,
      status: 'confirmed',
      paymentStatus: 'unpaid',
    });

    rideRequest.ride = ride._id;
    rideRequest.booking = booking._id;
    await rideRequest.save();

    this.logger.log(`RideRequest ${requestId} confirmed by passenger → Ride ${ride._id}`);
    return rideRequest;
  }

  // ─── REJECT ──────────────────────────────────────────

  async reject(requestId: string, passengerId: string): Promise<RideRequestDocument> {
    const rideRequest = await this.rideRequestModel.findOneAndUpdate(
      { _id: requestId, passenger: passengerId, status: 'proposed' },
      {
        $set: { status: 'pending' },
        $unset: { proposedBy: 1, proposedPrice: 1, proposedSeats: 1 },
      },
      { new: true },
    );

    if (!rideRequest) {
      throw new NotFoundException('Aucune proposition à rejeter pour cette demande');
    }

    this.logger.log(`RideRequest ${requestId} proposal rejected by passenger`);
    return rideRequest;
  }

  // ─── CANCEL ──────────────────────────────────────────

  async cancel(requestId: string, passengerId: string): Promise<{ message: string }> {
    const rideRequest = await this.rideRequestModel.findOneAndUpdate(
      { _id: requestId, passenger: passengerId, status: { $in: ['pending', 'proposed'] } },
      { $set: { status: 'cancelled' } },
      { new: true },
    );

    if (!rideRequest) {
      throw new NotFoundException('Demande introuvable ou déjà traitée');
    }

    this.logger.log(`RideRequest ${requestId} cancelled by passenger ${passengerId}`);
    return { message: 'Ride request cancelled' };
  }
}
