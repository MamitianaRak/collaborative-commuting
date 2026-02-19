import { Schema } from "mongoose";

export const UserSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, required: true },
    rating: { type: Number, default: 5.0 },
    ridesOffered: [{ type: Schema.Types.ObjectId, ref: "Ride" }],
    ridesTaken: [{ type: Schema.Types.ObjectId, ref: "Ride" }],
  },
  { timestamps: true }
);
