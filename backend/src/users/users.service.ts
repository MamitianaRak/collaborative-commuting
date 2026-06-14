import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Document } from 'mongoose';
import { UserDocument, UserPreferences } from './interfaces/user.interface';
import { UpdateUserDto } from './dto/update-user.dto';
import { RateUserDto } from './dto/rate-user.dto';

export interface BookingDocument extends Document {
  ride: string;
  user: string;
  seats: number;
  status: string;
}

export interface RideDocument extends Document {
  driver: string;
  departure: string;
  destination: string;
  date: Date;
  availableSeats: number;
  price: number;
  status: string;
}

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectModel('User') private readonly userModel: Model<UserDocument>,
    @InjectModel('Booking') private readonly bookingModel: Model<BookingDocument>,
    @InjectModel('Ride') private readonly rideModel: Model<RideDocument>,
  ) {}

  async findById(id: string): Promise<UserDocument> {
    const user = await this.userModel.findById(id).select('-password');
    if (!user) {
      this.logger.warn(`User not found: ${id}`);
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async getPublicProfile(id: string): Promise<{
    _id: string;
    firstName: string;
    lastName: string;
    photo?: string;
    bio?: string;
    isDriver: boolean;
    rating: number;
    ratingCount: number;
    preferences?: UserPreferences;
    createdAt: Date;
  }> {
    const user = await this.findById(id);
    return {
      _id: user._id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      photo: user.photo,
      bio: user.bio,
      isDriver: user.isDriver,
      rating: user.rating,
      ratingCount: user.ratingCount,
      preferences: user.preferences,
      createdAt: user.createdAt,
    };
  }

  async updateProfile(
    userId: string,
    currentUserId: string,
    updateDto: UpdateUserDto,
  ): Promise<UserDocument> {
    if (userId !== currentUserId) {
      this.logger.warn(`Unauthorized profile update attempt: ${currentUserId} → ${userId}`);
      throw new ForbiddenException('You can only update your own profile');
    }

    const user = await this.userModel
      .findByIdAndUpdate(userId, { $set: updateDto }, { new: true })
      .select('-password');

    if (!user) {
      throw new NotFoundException('User not found');
    }

    this.logger.log(`Profile updated: ${userId}`);
    return user;
  }

  async rateUser(
    targetUserId: string,
    raterUserId: string,
    rateDto: RateUserDto,
  ): Promise<{ message: string; rating: number; ratingCount: number }> {
    if (targetUserId === raterUserId) {
      this.logger.warn(`Self-rating blocked: ${raterUserId}`);
      throw new ForbiddenException('You cannot rate yourself');
    }

    const user = await this.userModel.findById(targetUserId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const currentRating = user.rating || 0;
    const currentCount = user.ratingCount || 0;
    const newRating =
      currentCount === 0
        ? rateDto.rating
        : (currentRating * currentCount + rateDto.rating) / (currentCount + 1);

    user.rating = Math.round(newRating * 100) / 100;
    user.ratingCount = currentCount + 1;
    await user.save();

    this.logger.log(`Rating: ${targetUserId} → ${user.rating}/5 (${user.ratingCount} reviews)`);

    return {
      message: 'Rating saved successfully',
      rating: user.rating,
      ratingCount: user.ratingCount,
    };
  }

  async getUserRides(userId: string) {
    const ridesAsDriver = await this.rideModel
      .find({ driver: userId })
      .sort({ date: -1 })
      .populate('driver', 'firstName lastName rating ratingCount photo');

    const bookingsAsPassenger = await this.bookingModel.find({ user: userId }).populate({
      path: 'ride',
      populate: { path: 'driver', select: 'firstName lastName rating ratingCount photo' },
    });

    const ridesAsPassenger = bookingsAsPassenger.filter((b) => b.ride).map((b) => b.ride);

    return {
      ridesAsDriver,
      ridesAsPassenger,
    };
  }

  async getUserBookings(userId: string) {
    // My bookings as passenger
    const myBookings = await this.bookingModel
      .find({ user: userId })
      .sort({ createdAt: -1 })
      .populate({
        path: 'ride',
        populate: { path: 'driver', select: 'firstName lastName rating ratingCount photo' },
      });

    // Booking requests received as driver
    const myRides = await this.rideModel.find({ driver: userId }).select('_id');
    const myRideIds = myRides.map((r) => r._id);
    const receivedBookings = await this.bookingModel
      .find({ ride: { $in: myRideIds } })
      .sort({ createdAt: -1 })
      .populate('user', 'firstName lastName rating ratingCount photo')
      .populate('ride', 'departure destination date price');

    return {
      asPassenger: myBookings,
      asDriver: receivedBookings,
    };
  }
}
