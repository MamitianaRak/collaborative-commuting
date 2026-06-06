import { Document, Types } from 'mongoose';

export interface ReportDocument extends Document {
  reporter: Types.ObjectId;
  reported: Types.ObjectId;
  reason: 'inappropriate_behavior' | 'no_show' | 'fraud' | 'other';
  description?: string;
  status: 'pending' | 'reviewed' | 'dismissed';
  createdAt: Date;
  updatedAt: Date;
}
