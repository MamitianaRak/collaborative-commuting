import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Logger,
  Request,
} from '@nestjs/common';
import { RidesService } from './rides.service';
import { CreateRideDto } from './dto/create-ride.dto';
import { UpdateRideDto } from './dto/update-ride.dto';
import { SearchRideDto } from './dto/search-ride.dto';
import { BookRideDto } from './dto/book-ride.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('rides')
export class RidesController {
  private readonly logger = new Logger(RidesController.name);

  constructor(private readonly ridesService: RidesService) {}

  @Get('search')
  async searchRides(
    @Query() searchDto: SearchRideDto,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Request() req?: any,
  ) {
    this.logger.log(`GET /rides/search ${JSON.stringify(searchDto)}`);
    const userId = req?.user?.sub;
    return this.ridesService.searchRides(
      searchDto,
      parseInt(page || '1', 10),
      parseInt(limit || '20', 10),
      userId,
    );
  }

  @Get()
  async findAll(@Query('page') page?: string, @Query('limit') limit?: string) {
    this.logger.log('GET /rides');
    return this.ridesService.findAll(parseInt(page || '1', 10), parseInt(limit || '20', 10));
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    this.logger.log(`GET /rides/${id}`);
    return this.ridesService.findById(id);
  }

  @Auth()
  @Post()
  async createRide(@Body() createDto: CreateRideDto, @CurrentUser('_id') userId: string) {
    this.logger.log(`POST /rides by ${userId}`);
    return this.ridesService.createRide(userId, createDto);
  }

  @Auth()
  @Put(':id')
  async updateRide(
    @Param('id') id: string,
    @Body() updateDto: UpdateRideDto,
    @CurrentUser('_id') userId: string,
  ) {
    this.logger.log(`PUT /rides/${id} by ${userId}`);
    return this.ridesService.updateRide(id, userId, updateDto);
  }

  @Auth()
  @Delete(':id')
  async deleteRide(@Param('id') id: string, @CurrentUser('_id') userId: string) {
    this.logger.log(`DELETE /rides/${id} by ${userId}`);
    return this.ridesService.deleteRide(id, userId);
  }

  @Auth()
  @Post(':id/book')
  async bookRide(
    @Param('id') id: string,
    @Body() bookDto: BookRideDto,
    @CurrentUser('_id') userId: string,
  ) {
    this.logger.log(`POST /rides/${id}/book by ${userId}`);
    return this.ridesService.bookRide(id, userId, bookDto);
  }

  @Auth()
  @Delete(':id/book')
  async cancelBooking(@Param('id') id: string, @CurrentUser('_id') userId: string) {
    this.logger.log(`DELETE /rides/${id}/book by ${userId}`);
    return this.ridesService.cancelBooking(id, userId);
  }

  @Auth()
  @Patch(':id/complete')
  async completeRide(@Param('id') id: string, @CurrentUser('_id') userId: string) {
    this.logger.log(`PATCH /rides/${id}/complete by ${userId}`);
    return this.ridesService.completeRide(id, userId);
  }

  @Auth()
  @Get(':id/chat-access')
  async getChatAccess(@Param('id') id: string, @CurrentUser('_id') userId: string) {
    this.logger.log(`GET /rides/${id}/chat-access by ${userId}`);
    return this.ridesService.getChatAccess(id, userId);
  }

  @Get(':id/passengers')
  async getRidePassengers(@Param('id') id: string) {
    this.logger.log(`GET /rides/${id}/passengers`);
    return this.ridesService.getRidePassengers(id);
  }

  @Auth()
  @Patch(':rideId/bookings/:bookingId/approve')
  async approveBooking(
    @Param('rideId') rideId: string,
    @Param('bookingId') bookingId: string,
    @CurrentUser('_id') userId: string,
  ) {
    this.logger.log(`PATCH /rides/${rideId}/bookings/${bookingId}/approve by ${userId}`);
    return this.ridesService.approveBooking(rideId, bookingId, userId);
  }

  @Auth()
  @Patch(':rideId/bookings/:bookingId/reject')
  async rejectBooking(
    @Param('rideId') rideId: string,
    @Param('bookingId') bookingId: string,
    @CurrentUser('_id') userId: string,
  ) {
    this.logger.log(`PATCH /rides/${rideId}/bookings/${bookingId}/reject by ${userId}`);
    return this.ridesService.rejectBooking(rideId, bookingId, userId);
  }
}
