import { Controller, Post, Delete, Body, Logger } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { RegisterPushTokenDto } from './dto/register-push-token.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Auth()
@Controller('notifications')
export class NotificationsController {
  private readonly logger = new Logger(NotificationsController.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('push-token')
  async register(@Body() dto: RegisterPushTokenDto, @CurrentUser('_id') userId: string) {
    this.logger.log(`POST /notifications/push-token by ${userId}`);
    return this.notificationsService.registerToken(userId, dto.token);
  }

  @Delete('push-token')
  async unregister(@Body() dto: RegisterPushTokenDto, @CurrentUser('_id') userId: string) {
    this.logger.log(`DELETE /notifications/push-token by ${userId}`);
    return this.notificationsService.unregisterToken(userId, dto.token);
  }
}
