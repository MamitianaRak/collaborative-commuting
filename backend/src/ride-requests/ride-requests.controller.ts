import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Logger,
} from '@nestjs/common';
import { RideRequestsService } from './ride-requests.service';
import { CreateRideRequestDto } from './dto/create-ride-request.dto';
import { NearbyRideRequestDto } from './dto/nearby-ride-request.dto';
import { ProposeRideRequestDto } from './dto/propose-ride-request.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('ride-requests')
export class RideRequestsController {
  private readonly logger = new Logger(RideRequestsController.name);

  constructor(private readonly rideRequestsService: RideRequestsService) {}

  @Auth()
  @Post()
  async create(
    @Body() dto: CreateRideRequestDto,
    @CurrentUser('_id') userId: string,
  ) {
    this.logger.log(`POST /ride-requests by ${userId}`);
    return this.rideRequestsService.create(userId, dto);
  }

  @Auth()
  @Get('nearby')
  async getNearby(
    @Query() query: NearbyRideRequestDto,
    @CurrentUser('_id') userId: string,
  ) {
    this.logger.log(`GET /ride-requests/nearby by ${userId}`);
    return this.rideRequestsService.getNearby(userId, query.lat, query.lng, query.radius);
  }

  @Auth()
  @Get(':id')
  async getStatus(
    @Param('id') id: string,
    @CurrentUser('_id') userId: string,
  ) {
    this.logger.log(`GET /ride-requests/${id} by ${userId}`);
    return this.rideRequestsService.getStatus(id, userId);
  }

  @Auth()
  @Patch(':id/propose')
  async propose(
    @Param('id') id: string,
    @CurrentUser('_id') userId: string,
    @Body() dto: ProposeRideRequestDto,
  ) {
    this.logger.log(`PATCH /ride-requests/${id}/propose by ${userId}`);
    return this.rideRequestsService.propose(id, userId, dto.price, dto.seats);
  }

  @Auth()
  @Patch(':id/confirm')
  async confirm(
    @Param('id') id: string,
    @CurrentUser('_id') userId: string,
  ) {
    this.logger.log(`PATCH /ride-requests/${id}/confirm by ${userId}`);
    return this.rideRequestsService.confirm(id, userId);
  }

  @Auth()
  @Patch(':id/reject')
  async reject(
    @Param('id') id: string,
    @CurrentUser('_id') userId: string,
  ) {
    this.logger.log(`PATCH /ride-requests/${id}/reject by ${userId}`);
    return this.rideRequestsService.reject(id, userId);
  }

  @Auth()
  @Delete(':id')
  async cancel(
    @Param('id') id: string,
    @CurrentUser('_id') userId: string,
  ) {
    this.logger.log(`DELETE /ride-requests/${id} by ${userId}`);
    return this.rideRequestsService.cancel(id, userId);
  }
}
