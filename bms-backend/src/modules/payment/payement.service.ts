import Razorpay from "razorpay";
import crypto from "crypto";
import mongoose from "mongoose";
import { config } from "../../config/config";
import { ShowModel } from "../show/show.model";
import { PaymentAttemptModel } from "./payment-attempt.model";
import { ICreatePaymentOrder, IVerifyPayment } from "./payment.interface";

const razorpay = new Razorpay({ key_id: config.razorpayKey, key_secret: config.razorpaySecret });

const seatPrice = (show: any, id: string): number => {
  const match = /^([A-Z]+)(\d+)$/.exec(id);
  if (!match) throw new Error(`Invalid seat identifier: ${id}`);
  const row = show.seatLayout.find((r: any) => r.row === match[1]);
  const seat = row?.seats.find((s: any) => s.number === Number(match[2]));
  if (!seat) throw new Error(`Seat does not exist: ${id}`);
  if (seat.status !== "AVAILABLE") throw new Error(`Seat ${id} is not available`);
  const price = Number(row.price ?? show.priceMap?.[row.type] ?? show.priceMap?.[row.row]);
  if (!Number.isFinite(price) || price <= 0) throw new Error(`Price not configured for row ${row.row}`);
  return price;
};

export const createOrder = async (data: ICreatePaymentOrder, userId: string) => {
  if (!mongoose.isValidObjectId(data.showId)) throw new Error("Invalid show ID");
  if (!Array.isArray(data.seats) || data.seats.length < 1 || data.seats.length > 8 ||
      new Set(data.seats).size !== data.seats.length) throw new Error("Select 1–8 unique seats");
  const show = await ShowModel.findById(data.showId);
  if (!show) throw new Error("Show not found");
  const ticketTotal = data.seats.reduce((sum, id) => sum + seatPrice(show, id), 0);
  const convenienceFee = Math.round(ticketTotal * 0.02);
  const amountPaise = (ticketTotal + convenienceFee) * 100;
  const order = await razorpay.orders.create({
    amount: amountPaise, currency: "INR", receipt: `bms_${Date.now()}`,
    notes: { userId, showId: data.showId, seats: data.seats.join(",") }
  });
  await PaymentAttemptModel.create({
    userId, showId: data.showId, seats: data.seats, amountPaise,
    razorpayOrderId: order.id, expiresAt: new Date(Date.now() + 15 * 60 * 1000)
  });
  return { orderId: order.id, amount: order.amount, currency: order.currency,
    key: config.razorpayKey, breakdown: { ticketTotal, convenienceFee, total: ticketTotal + convenienceFee } };
};

export const verifyPayment = async (data: IVerifyPayment, userId: string) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = data;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) throw new Error("Missing Razorpay verification fields");
  const attempt = await PaymentAttemptModel.findOne({
    razorpayOrderId: razorpay_order_id, userId, status: "CREATED", expiresAt: { $gt: new Date() }
  });
  if (!attempt) throw new Error("Payment order not found, expired, or already processed");
  const expected = crypto.createHmac("sha256", config.razorpaySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`).digest();
  const supplied = Buffer.from(razorpay_signature, "hex");
  if (supplied.length !== expected.length || !crypto.timingSafeEqual(expected, supplied)) throw new Error("Payment signature verification failed");
  const payment = await razorpay.payments.fetch(razorpay_payment_id);
  if (payment.order_id !== razorpay_order_id || Number(payment.amount) !== attempt.amountPaise ||
      payment.currency !== "INR" || !["authorized", "captured"].includes(payment.status)) {
    throw new Error("Payment details do not match this order");
  }
  attempt.razorpayPaymentId = razorpay_payment_id;
  attempt.status = "PAID";
  await attempt.save();
  return { verified: true, showId: attempt.showId, seats: attempt.seats, paymentId: razorpay_payment_id, amount: attempt.amountPaise / 100 };
};
