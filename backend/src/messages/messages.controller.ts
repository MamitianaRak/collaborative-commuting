import { Body, Controller, Get, Logger, Param, Post, Put } from '@nestjs/common';
import { Auth } from '../auth/decorators/auth.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { MessagesService } from './messages.service';
import { SendMessageDto } from './dto/send-message.dto';
import { MarkReadDto } from './dto/mark-read.dto';

@Controller('messages')
export class MessagesController {
  private readonly logger = new Logger(MessagesController.name);

  constructor(private readonly messagesService: MessagesService) {}

  @Auth()
  @Get('conversations')
  async getConversations(@CurrentUser('_id') currentUserId: string) {
    this.logger.log(`GET /messages/conversations by ${currentUserId}`);
    return this.messagesService.getConversations(currentUserId);
  }

  @Auth()
  @Get('conversation/:userId')
  async getConversation(
    @CurrentUser('_id') currentUserId: string,
    @Param('userId') userId: string,
  ) {
    this.logger.log(`GET /messages/conversation/${userId} by ${currentUserId}`);
    return this.messagesService.getConversation(currentUserId, userId);
  }

  @Auth()
  @Post()
  async sendMessage(@CurrentUser('_id') currentUserId: string, @Body() dto: SendMessageDto) {
    this.logger.log(`POST /messages by ${currentUserId}`);
    return this.messagesService.sendMessage(currentUserId, dto);
  }

  @Auth()
  @Put(':id/read')
  async markMessageRead(
    @CurrentUser('_id') currentUserId: string,
    @Param('id') messageId: string,
    @Body() dto: MarkReadDto,
  ) {
    this.logger.log(`PUT /messages/${messageId}/read by ${currentUserId}`);
    return this.messagesService.markMessageRead(currentUserId, messageId, dto);
  }

  @Auth()
  @Get('ride/:rideId')
  async getRideMessages(
    @CurrentUser('_id') currentUserId: string,
    @Param('rideId') rideId: string,
  ) {
    this.logger.log(`GET /messages/ride/${rideId} by ${currentUserId}`);
    return this.messagesService.getRideMessages(currentUserId, rideId);
  }
}
