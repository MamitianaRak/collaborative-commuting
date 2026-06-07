import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type PeerMappingDocument = PeerMapping & Document;

@Schema({ timestamps: true })
export class PeerMapping {
  @Prop({ required: true })
  peerId: string;

  @Prop({ required: true, index: true })
  userId: string;

  @Prop({ required: true })
  username: string;

  @Prop({ default: false })
  isDriver: boolean;

  @Prop({ default: true })
  isConnected: boolean;

  @Prop()
  connectedAt: Date;

  @Prop()
  lastReconnectedAt?: Date;

  @Prop({ default: 0 })
  reconnectionCount: number;
}

export const PeerMappingSchema = SchemaFactory.createForClass(PeerMapping);
