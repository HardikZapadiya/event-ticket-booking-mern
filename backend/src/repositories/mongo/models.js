import mongoose from "mongoose";

const { Schema } = mongoose;

export const User = mongoose.model("User", new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["user", "admin"], default: "user" },
}));

export const Event = mongoose.model("Event", new Schema({
  code: { type: String, required: true, unique: true }, // stored upper-case by the service
  name: { type: String, required: true },
  venue: { type: String, required: true },
  category: { type: String, required: true },
  startsAt: { type: Date, required: true, index: true },
  pricePaise: { type: Number, required: true, min: 0 },
  // The floor of 0 is a second line of defence behind the atomic $gte check.
  seatsAvailable: { type: Number, required: true, min: 0 },
}));

export const Booking = mongoose.model("Booking", new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
  tickets: { type: Number, required: true, min: 1 },
  totalPaise: { type: Number, required: true },
  bookedAt: { type: Date, required: true },
  status: { type: String, enum: ["confirmed", "cancelled"], required: true },
}));
