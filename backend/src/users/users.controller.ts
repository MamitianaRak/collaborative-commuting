import {
  Controller,
  Get,
  Put,
  Post,
  Param,
  Body,
  Logger,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UsersService } from './users.service';
import { UploadService } from '../upload/upload.service';
import { Auth, CurrentUser } from '../auth/decorators';
import { UpdateUserDto } from './dto/update-user.dto';
import { RateUserDto } from './dto/rate-user.dto';

@Controller('users')
export class UsersController {
  private readonly logger = new Logger(UsersController.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly uploadService: UploadService,
  ) {}

  @Get(':id')
  async getProfile(@Param('id') id: string) {
    this.logger.log(`GET public profile: userId=${id}`);
    return this.usersService.getPublicProfile(id);
  }

  @Auth()
  @Put(':id')
  async updateProfile(
    @Param('id') id: string,
    @Body() updateDto: UpdateUserDto,
    @CurrentUser('_id') currentUserId: string,
  ) {
    this.logger.log(`PUT update profile: userId=${id} by ${currentUserId}`);
    return this.usersService.updateProfile(id, currentUserId.toString(), updateDto);
  }

  @Auth()
  @Post(':id/rate')
  async rateUser(
    @Param('id') id: string,
    @Body() rateDto: RateUserDto,
    @CurrentUser('_id') currentUserId: string,
  ) {
    this.logger.log(
      `POST rate user: targetId=${id} by ${currentUserId} (rating: ${rateDto.rating})`,
    );
    return this.usersService.rateUser(id, currentUserId.toString(), rateDto);
  }

  @Get(':id/rides')
  async getUserRides(@Param('id') id: string) {
    this.logger.log(`GET user rides: userId=${id}`);
    return this.usersService.getUserRides(id);
  }

  @Auth()
  @Get(':id/bookings')
  async getUserBookings(@Param('id') id: string) {
    this.logger.log(`GET user bookings: userId=${id}`);
    return this.usersService.getUserBookings(id);
  }

  @Auth()
  @Post(':id/photo')
  @UseInterceptors(FileInterceptor('photo', { storage: undefined }))
  async uploadPhoto(
    @Param('id') id: string,
    @UploadedFile() file: { buffer: Buffer; mimetype: string; size: number; originalname: string },
    @CurrentUser('_id') currentUserId: string,
  ) {
    this.logger.log(`POST upload photo: userId=${id} by ${currentUserId}`);
    const photoUrl = await this.uploadService.uploadProfilePhoto(file);
    return this.usersService.updateProfile(id, currentUserId.toString(), { photo: photoUrl });
  }
}
