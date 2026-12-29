import { Request, Response, NextFunction } from "express";
import { holdSeats, releaseSeatHolds } from "./seat-lock.service";

export async function holdSeatsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { showId, seats } = req.body;
    const result = await holdSeats(showId, seats, req.user._id);
    res.status(200).json({ success: true, ...result });
  } catch (error) { next(error); }
}

export async function releaseSeatsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { showId, seats } = req.body;
    await releaseSeatHolds(showId, seats, req.user._id);
    res.status(200).json({ success: true, message: "Your seat holds were released" });
  } catch (error) { next(error); }
}
