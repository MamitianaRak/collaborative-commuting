import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MatchesController } from './matches.controller';
import { MatchesService } from './matches.service';
import { RideSchema } from '../rides/schemas/ride.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: 'Ride', schema: RideSchema }])],
  controllers: [MatchesController],
  providers: [MatchesService],
  exports: [MatchesService],
})
export class MatchesModule {}
