import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RideRequestsController } from './ride-requests.controller';
import { RideRequestsService } from './ride-requests.service';
import { RideRequestSchema } from './schemas/ride-request.schema';
import { RidesModule } from '../rides/rides.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'RideRequest', schema: RideRequestSchema },
    ]),
    RidesModule,
    UsersModule,
  ],
  controllers: [RideRequestsController],
  providers: [RideRequestsService],
  exports: [RideRequestsService],
})
export class RideRequestsModule {}
