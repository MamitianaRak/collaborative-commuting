import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RidesController } from './rides.controller';
import { RidesService } from './rides.service';
import { RideSchema } from './schemas/ride.schema';
import { BookingSchema } from './schemas/booking.schema';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Ride', schema: RideSchema },
      { name: 'Booking', schema: BookingSchema },
    ]),
    UsersModule,
  ],
  controllers: [RidesController],
  providers: [RidesService],
  exports: [RidesService, MongooseModule],
})
export class RidesModule {}
