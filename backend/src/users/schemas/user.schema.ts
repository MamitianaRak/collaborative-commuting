import { Schema } from 'mongoose';

export const UserSchema = new Schema(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, required: true },
    bio: { type: String, maxlength: 200 },
    photo: { type: String },
    isDriver: { type: Boolean, default: false },
    rating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    ridesOffered: [{ type: Schema.Types.ObjectId, ref: 'Ride' }],
    ridesTaken: [{ type: Schema.Types.ObjectId, ref: 'Ride' }],
    refreshToken: { type: String },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
    emailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String },
    emailVerificationExpires: { type: Date },
    phoneVerified: { type: Boolean, default: false },
    blockedUsers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    pushTokens: [{ type: String }],
    preferences: {
      music: { type: Boolean, default: false },
      silence: { type: Boolean, default: false },
      animals: { type: Boolean, default: false },
      smoker: { type: Boolean, default: false },
    },
  },
  { timestamps: true },
);
