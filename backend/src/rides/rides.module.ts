import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RidesController } from './rides.controller';
import { RidesService } from './rides.service';
import { RideSubscriptionsController } from './ride-subscriptions.controller';
import { RideSubscriptionsService } from './ride-subscriptions.service';
import { RideSchema } from './schemas/ride.schema';
import { BookingSchema } from './schemas/booking.schema';
import { RideSubscriptionSchema } from './schemas/ride-subscription.schema';
import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Ride', schema: RideSchema },
      { name: 'Booking', schema: BookingSchema },
      { name: 'RideSubscription', schema: RideSubscriptionSchema },
    ]),
    UsersModule,
    NotificationsModule,
  ],
  // RideSubscriptionsController must be registered before RidesController so that
  // /rides/subscriptions isn't matched by RidesController's `@Get(':id')` route.
  controllers: [RideSubscriptionsController, RidesController],
  providers: [RidesService, RideSubscriptionsService],
  exports: [RidesService, RideSubscriptionsService, MongooseModule],
})
export class RidesModule {}
