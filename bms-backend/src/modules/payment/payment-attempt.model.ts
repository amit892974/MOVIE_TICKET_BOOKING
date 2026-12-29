import mongoose, { Schema } from "mongoose";

const paymentAttemptSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  showId: { type: Schema.Types.ObjectId, ref: "Show", required: true },
  seats: { type: [String], required: true },
  amountPaise: { type: Number, required: true },
  currency: { type: String, enum: ["INR"], default: "INR" },
  razorpayOrderId: { type: String, required: true, unique: true },
  razorpayPaymentId: { type: String },
  status: { type: String, enum: ["CREATED", "PAID", "FAILED", "BOOKED"], default: "CREATED" },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } }
}, { timestamps: true });

export const PaymentAttemptModel = mongoose.model("PaymentAttempt", paymentAttemptSchema);
