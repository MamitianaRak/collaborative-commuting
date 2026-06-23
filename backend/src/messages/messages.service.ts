import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { MessageDocument } from './interfaces/message.interface';
import { SendMessageDto } from './dto/send-message.dto';
import { MarkReadDto } from './dto/mark-read.dto';
import { UserDocument } from '../users/interfaces/user.interface';
import { RideDocument } from '../rides/interfaces/ride.interface';
import { PushService } from '../notifications/push.service';

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    @InjectModel('Message') private readonly messageModel: Model<MessageDocument>,
    @InjectModel('User') private readonly userModel: Model<UserDocument>,
    @InjectModel('Ride') private readonly rideModel: Model<RideDocument>,
    private readonly pushService: PushService,
  ) {}

  async getConversations(currentUserId: string): Promise<any[]> {
    const messages = await this.messageModel
      .find({
        ride: { $exists: false },
        $or: [{ sender: currentUserId }, { receiver: currentUserId }],
      })
      .populate('sender', 'firstName lastName photo')
      .populate('receiver', 'firstName lastName photo')
      .sort({ createdAt: -1 });

    const conversations = new Map<string, any>();

    for (const message of messages) {
      const sender = message.sender as any;
      const receiver = message.receiver as any;
      if (!sender || !receiver) continue;

      const senderId = sender._id?.toString?.() ?? sender.toString();
      const isSender = senderId === currentUserId;
      const otherUser = isSender ? receiver : sender;
      const otherUserId = otherUser._id?.toString?.() ?? otherUser.toString();

      if (!conversations.has(otherUserId)) {
        const fullName = [otherUser.firstName, otherUser.lastName].filter(Boolean).join(' ').trim();
        conversations.set(otherUserId, {
          _id: otherUserId,
          participantId: otherUserId,
          participantName: fullName || otherUser.email || 'Utilisateur',
          participantAvatar: otherUser.photo,
          lastMessage: message,
          unreadCount: 0,
          updatedAt: message.createdAt,
        });
      }

      if (!isSender && !message.isRead) {
        const item = conversations.get(otherUserId);
        item.unreadCount += 1;
      }
    }

    return Array.from(conversations.values());
  }

  async getConversation(currentUserId: string, otherUserId: string): Promise<MessageDocument[]> {
    if (currentUserId === otherUserId) {
      throw new BadRequestException('Impossible de recuperer une conversation avec soi-meme');
    }

    if (!isValidObjectId(otherUserId)) {
      throw new BadRequestException('Identifiant utilisateur invalide');
    }

    const otherUser = await this.userModel.findById(otherUserId).select('_id');
    if (!otherUser) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    const messages = await this.messageModel
      .find({
        $or: [
          { sender: currentUserId, receiver: otherUserId },
          { sender: otherUserId, receiver: currentUserId },
        ],
      })
      .populate('sender', 'firstName lastName photo')
      .populate('receiver', 'firstName lastName photo')
      .sort({ createdAt: 1 });

    return messages;
  }

  async sendMessage(currentUserId: string, dto: SendMessageDto): Promise<MessageDocument> {
    if (!dto.receiverId && !dto.rideId) {
      throw new BadRequestException('receiverId ou rideId est requis');
    }

    if (dto.receiverId) {
      const receiver = await this.userModel.findById(dto.receiverId).select('_id');
      if (!receiver) {
        throw new NotFoundException('Destinataire introuvable');
      }
      if (dto.receiverId === currentUserId) {
        throw new BadRequestException('Impossible de s envoyer un message');
      }
    }

    if (dto.rideId) {
      const ride = await this.rideModel.findById(dto.rideId).select('_id status');
      if (!ride) {
        throw new NotFoundException('Trajet introuvable');
      }
      if (ride.status === 'cancelled') {
        throw new BadRequestException('Impossible d envoyer un message pour un trajet annule');
      }
    }

    const message = await this.messageModel.create({
      sender: currentUserId,
      receiver: dto.receiverId,
      ride: dto.rideId,
      content: dto.content,
    });

    this.logger.log(`Message sent by ${currentUserId} (messageId: ${message._id})`);

    if (dto.receiverId) {
      this.notifyNewMessage(currentUserId, dto.receiverId, dto.content).catch((error) =>
        this.logger.warn(`Failed to send push notification: ${(error as Error).message}`),
      );
    }

    return this.messageModel
      .findById(message._id)
      .populate('sender', 'firstName lastName photo')
      .populate('receiver', 'firstName lastName photo')
      .populate('ride', 'departure destination date')
      .orFail();
  }

  async markMessageRead(
    currentUserId: string,
    messageId: string,
    dto: MarkReadDto,
  ): Promise<MessageDocument> {
    const message = await this.messageModel.findById(messageId);
    if (!message) {
      throw new NotFoundException('Message introuvable');
    }

    if (!message.receiver || message.receiver.toString() !== currentUserId) {
      throw new ForbiddenException('Vous ne pouvez marquer en lu que vos messages recus');
    }

    const isRead = dto.isRead ?? true;
    message.isRead = isRead;
    message.readAt = isRead ? new Date() : undefined;
    await message.save();

    return this.messageModel
      .findById(messageId)
      .populate('sender', 'firstName lastName photo')
      .populate('receiver', 'firstName lastName photo')
      .populate('ride', 'departure destination date')
      .orFail();
  }

  async getRideMessages(currentUserId: string, rideId: string): Promise<MessageDocument[]> {
    const ride = await this.rideModel.findById(rideId).select('_id driver');
    if (!ride) {
      throw new NotFoundException('Trajet introuvable');
    }

    const messages = await this.messageModel
      .find({ ride: rideId })
      .populate('sender', 'firstName lastName photo')
      .populate('receiver', 'firstName lastName photo')
      .sort({ createdAt: 1 });

    const canAccess =
      ride.driver?.toString() === currentUserId ||
      messages.some(
        (msg) =>
          msg.sender?.toString() === currentUserId || msg.receiver?.toString() === currentUserId,
      );

    if (!canAccess) {
      throw new ForbiddenException('Vous ne pouvez pas acceder a cette conversation de trajet');
    }

    return messages;
  }

  private async notifyNewMessage(
    senderId: string,
    receiverId: string,
    content: string,
  ): Promise<void> {
    const [sender, receiver] = await Promise.all([
      this.userModel.findById(senderId).select('firstName lastName'),
      this.userModel.findById(receiverId).select('pushTokens'),
    ]);

    if (!receiver?.pushTokens?.length) {
      return;
    }

    const senderName = [sender?.firstName, sender?.lastName].filter(Boolean).join(' ').trim();

    await this.pushService.sendToTokens(
      receiver.pushTokens,
      senderName || 'Nouveau message',
      content,
      { type: 'message', senderId },
    );
  }
}
