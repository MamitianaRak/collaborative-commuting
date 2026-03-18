import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UpdateUserDto } from './dto/update-user.dto';
import { RateUserDto } from './dto/rate-user.dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(@InjectModel('User') private userModel: Model<any>) {}

  async findById(id: string) {
    const user = await this.userModel.findById(id).select('-password');
    if (!user) {
      this.logger.warn(`Utilisateur non trouvé: ${id}`);
      throw new NotFoundException('Utilisateur non trouvé');
    }
    return user;
  }

  async getPublicProfile(id: string) {
    const user = await this.findById(id);
    return {
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      photo: user.photo,
      bio: user.bio,
      isDriver: user.isDriver,
      rating: user.rating,
      ratingCount: user.ratingCount,
      createdAt: user.createdAt,
    };
  }

  async updateProfile(userId: string, currentUserId: string, updateDto: UpdateUserDto) {
    if (userId !== currentUserId) {
      this.logger.warn(`Tentative de modification non autorisée: ${currentUserId} → ${userId}`);
      throw new ForbiddenException('Vous ne pouvez modifier que votre propre profil');
    }

    const user = await this.userModel
      .findByIdAndUpdate(userId, { $set: updateDto }, { new: true })
      .select('-password');

    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    this.logger.log(`Profil mis à jour: ${userId}`);
    return user;
  }

  async rateUser(targetUserId: string, raterUserId: string, rateDto: RateUserDto) {
    if (targetUserId === raterUserId) {
      this.logger.warn(`Auto-notation bloquée: ${raterUserId}`);
      throw new ForbiddenException('Vous ne pouvez pas vous noter vous-même');
    }

    const user = await this.userModel.findById(targetUserId);
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    const currentRating = user.rating || 0;
    const currentCount = user.ratingCount || 0;
    const newRating = currentCount === 0
      ? rateDto.rating
      : (currentRating * currentCount + rateDto.rating) / (currentCount + 1);

    user.rating = Math.round(newRating * 100) / 100;
    user.ratingCount = currentCount + 1;
    await user.save();

    this.logger.log(`Notation: ${targetUserId} → ${user.rating}/5 (${user.ratingCount} avis)`);

    return {
      message: 'Note enregistrée avec succès',
      rating: user.rating,
      ratingCount: user.ratingCount,
    };
  }

  async getUserRides(userId: string) {
    const user = await this.userModel
      .findById(userId)
      .select('ridesOffered ridesTaken');

    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    return {
      ridesOffered: user.ridesOffered,
      ridesTaken: user.ridesTaken,
    };
  }
}
