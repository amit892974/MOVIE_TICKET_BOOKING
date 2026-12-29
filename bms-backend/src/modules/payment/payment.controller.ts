import { Request, Response, NextFunction } from "express";
import * as PaymentService from "./payement.service";
export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json({ success: true, order: await PaymentService.createOrder(req.body, req.user._id) }); }
  catch (error) { next(error); }
};
export const verifyPayment = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json({ success: true, payment: await PaymentService.verifyPayment(req.body, req.user._id) }); }
  catch (error) { next(error); }
};
