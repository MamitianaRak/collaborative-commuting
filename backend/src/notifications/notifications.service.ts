import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UserDocument } from '../users/interfaces/user.interface';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(@InjectModel('User') private readonly userModel: Model<UserDocument>) {}

  async registerToken(userId: string, token: string): Promise<{ message: string }> {
    await this.userModel.findByIdAndUpdate(userId, { $addToSet: { pushTokens: token } });
    this.logger.log(`Push token registered for user ${userId}`);
    return { message: 'Push token registered' };
  }

  async unregisterToken(userId: string, token: string): Promise<{ message: string }> {
    await this.userModel.findByIdAndUpdate(userId, { $pull: { pushTokens: token } });
    this.logger.log(`Push token unregistered for user ${userId}`);
    return { message: 'Push token unregistered' };
  }
}
