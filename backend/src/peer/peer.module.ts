import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PeerController } from './peer.controller';
import { PeerService } from './peer.service';
import { PeerMapping, PeerMappingSchema } from './schemas/peer-mapping.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: PeerMapping.name, schema: PeerMappingSchema }])],
  controllers: [PeerController],
  providers: [PeerService],
  exports: [PeerService],
})
export class PeerModule {}
