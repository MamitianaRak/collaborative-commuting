import { Controller, Get, Post, Patch, Delete, Body, Param, Logger } from '@nestjs/common';
import { RideSubscriptionsService } from './ride-subscriptions.service';
import { CreateRideSubscriptionDto } from './dto/create-ride-subscription.dto';
import { UpdateRideSubscriptionDto } from './dto/update-ride-subscription.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Auth()
@Controller('rides/subscriptions')
export class RideSubscriptionsController {
  private readonly logger = new Logger(RideSubscriptionsController.name);

  constructor(private readonly subscriptionsService: RideSubscriptionsService) {}

  @Post()
  async create(@Body() createDto: CreateRideSubscriptionDto, @CurrentUser('_id') userId: string) {
    this.logger.log(`POST /rides/subscriptions by ${userId}`);
    return this.subscriptionsService.create(userId, createDto);
  }

  @Get()
  async findAll(@CurrentUser('_id') userId: string) {
    this.logger.log(`GET /rides/subscriptions by ${userId}`);
    return this.subscriptionsService.findAllForUser(userId);
  }

  @Get(':id')
  async findById(@Param('id') id: string, @CurrentUser('_id') userId: string) {
    this.logger.log(`GET /rides/subscriptions/${id} by ${userId}`);
    return this.subscriptionsService.findById(id, userId);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateRideSubscriptionDto,
    @CurrentUser('_id') userId: string,
  ) {
    this.logger.log(`PATCH /rides/subscriptions/${id} by ${userId}`);
    return this.subscriptionsService.update(id, userId, updateDto);
  }

  @Delete(':id')
  async cancel(@Param('id') id: string, @CurrentUser('_id') userId: string) {
    this.logger.log(`DELETE /rides/subscriptions/${id} by ${userId}`);
    return this.subscriptionsService.cancel(id, userId);
  }
}
