import { Controller, Get, Put, Post, Param, Body, Logger } from '@nestjs/common';
import { UsersService } from './users.service';
import { Auth, CurrentUser } from '../auth/decorators';
import { UpdateUserDto } from './dto/update-user.dto';
import { RateUserDto } from './dto/rate-user.dto';

@Controller('users')
export class UsersController {
  private readonly logger = new Logger(UsersController.name);

  constructor(private readonly usersService: UsersService) {}

  @Get(':id')
  async getProfile(@Param('id') id: string) {
    this.logger.log(`GET profil public: userId=${id}`);
    return this.usersService.getPublicProfile(id);
  }

  @Auth()
  @Put(':id')
  async updateProfile(
    @Param('id') id: string,
    @Body() updateDto: UpdateUserDto,
    @CurrentUser('_id') currentUserId: string,
  ) {
    this.logger.log(`PUT mise à jour profil: userId=${id} par ${currentUserId}`);
    return this.usersService.updateProfile(id, currentUserId.toString(), updateDto);
  }

  @Auth()
  @Post(':id/rate')
  async rateUser(
    @Param('id') id: string,
    @Body() rateDto: RateUserDto,
    @CurrentUser('_id') currentUserId: string,
  ) {
    this.logger.log(`POST notation: userId=${id} par ${currentUserId} (note: ${rateDto.rating})`);
    return this.usersService.rateUser(id, currentUserId.toString(), rateDto);
  }

  @Get(':id/rides')
  async getUserRides(@Param('id') id: string) {
    this.logger.log(`GET trajets: userId=${id}`);
    return this.usersService.getUserRides(id);
  }
}
