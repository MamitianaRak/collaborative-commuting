import { Document, Types } from 'mongoose';

export interface UserDocument extends Document {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
  bio?: string;
  photo?: string;
  isDriver: boolean;
  rating: number;
  ratingCount: number;
  ridesOffered: Types.ObjectId[];
  ridesTaken: Types.ObjectId[];
  refreshToken?: string;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  emailVerified: boolean;
  emailVerificationToken?: string;
  emailVerificationExpires?: Date;
  phoneVerified: boolean;
  blockedUsers?: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}
