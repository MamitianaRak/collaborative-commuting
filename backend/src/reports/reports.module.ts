import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { ReportSchema } from './schemas/report.schema';
import { UsersModule } from '../users/users.module';
import { RideSchema } from '../rides/schemas/ride.schema';
import { BookingSchema } from '../rides/schemas/booking.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Report', schema: ReportSchema },
      { name: 'Ride', schema: RideSchema },
      { name: 'Booking', schema: BookingSchema },
    ]),
    UsersModule,
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
  exports: [ReportsService],
})
export class ReportsModule {}
