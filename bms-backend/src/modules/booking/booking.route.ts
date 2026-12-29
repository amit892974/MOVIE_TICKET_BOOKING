import { Router } from "express";
import * as BookingController from "./booking.controller";
import { holdSeatsHandler, releaseSeatsHandler } from "./seat-lock.controller";
import { isVerifiedUser } from "../../middlewares/auth.middleware";

const router = Router();
router.post("/holds", isVerifiedUser, holdSeatsHandler);
router.delete("/holds", isVerifiedUser, releaseSeatsHandler);
router.post("/", isVerifiedUser, BookingController.createBookingHandler);
router.get("/", isVerifiedUser, BookingController.getUserBookingsHandler);
export default router;
