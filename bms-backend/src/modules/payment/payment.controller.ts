import { Request, Response, NextFunction } from "express";
import { createRazorpayOrder, verifyRazorpayPayment } from "./razorpay.service";

export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { showId, seats } = req.body;
    const order = await createRazorpayOrder(req.user._id, showId, seats);
    res.status(201).json({ success: true, order });
  } catch (error) { next(error); }
};

export const verifyPayment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payment = await verifyRazorpayPayment(req.user._id, req.body);
    res.status(200).json({ success: true, payment });
  } catch (error) { next(error); }
};
