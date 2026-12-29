import Razorpay from "razorpay";
import crypto from "crypto";
import { config } from "../../config/config";
import { ShowModel } from "../show/show.model";
import { PaymentAttemptModel } from "./payment-attempt.model";

const gateway = new Razorpay({ key_id: config.razorpayKey, key_secret: config.razorpaySecret });

function priceForSeat(show: any, seatId: string) {
  const match = /^([A-Z]+)(\d+)$/.exec(seatId);
  if (!match) throw new Error(`Invalid seat: ${seatId}`);
  const row = show.seatLayout.find((r: any) => r.row === match[1]);
  const seat = row?.seats.find((s: any) => s.number === Number(match[2]));
  if (!seat) throw new Error(`Seat does not exist: ${seatId}`);
  if (seat.status !== "AVAILABLE") throw new Error(`Seat unavailable: ${seatId}`);
  const price = Number(row.price ?? show.priceMap?.[row.type] ?? show.priceMap?.[row.row]);
  if (!Number.isFinite(price) || price <= 0) throw new Error(`Price missing for row ${row.row}`);
  return price;
}

export async function createRazorpayOrder(userId: string, showId: string, seats: string[]) {
  if (!Array.isArray(seats) || seats.length < 1 || seats.length > 8 || new Set(seats).size !== seats.length)
    throw new Error("Select 1–8 unique seats");
  const show = await ShowModel.findById(showId);
  if (!show) throw new Error("Show not found");
  const ticketTotal = seats.reduce((sum, id) => sum + priceForSeat(show, id), 0);
  const convenienceFee = Math.round(ticketTotal * 0.02);
  const amountPaise = (ticketTotal + convenienceFee) * 100;
  const order = await gateway.orders.create({
    amount: amountPaise, currency: "INR", receipt: `bms_${Date.now()}`,
    notes: { userId, showId, seats: seats.join(",") }
  });
  await PaymentAttemptModel.create({
    userId, showId, seats, amountPaise, razorpayOrderId: order.id,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000)
  });
  return { orderId: order.id, amount: order.amount, currency: order.currency,
    key: config.razorpayKey, breakdown: { ticketTotal, convenienceFee, total: ticketTotal + convenienceFee } };
}

export async function verifyRazorpayPayment(userId: string, input: {
  razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string;
}) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = input;
  const attempt = await PaymentAttemptModel.findOne({
    userId, razorpayOrderId: razorpay_order_id, status: "CREATED", expiresAt: { $gt: new Date() }
  });
  if (!attempt) throw new Error("Order is invalid, expired, or already processed");
  const expected = crypto.createHmac("sha256", config.razorpaySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`).digest();
  const supplied = Buffer.from(razorpay_signature || "", "hex");
  if (supplied.length !== expected.length || !crypto.timingSafeEqual(expected, supplied))
    throw new Error("Razorpay signature verification failed");
  const payment = await gateway.payments.fetch(razorpay_payment_id);
  if (payment.order_id !== razorpay_order_id || Number(payment.amount) !== attempt.amountPaise ||
      payment.currency !== "INR" || !["authorized", "captured"].includes(payment.status))
    throw new Error("Payment details mismatch");
  attempt.razorpayPaymentId = razorpay_payment_id;
  attempt.status = "PAID";
  await attempt.save();
  return { verified: true, showId: attempt.showId, seats: attempt.seats, paymentId: razorpay_payment_id };
}
