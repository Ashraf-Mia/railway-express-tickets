import { Router } from "express";
import { trainsRouter } from "../modules/train/train.route.ts";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { paymentRouter } from "../modules/payment/payment.route.ts";

const router = Router();
router.use("/trains", trainsRouter);
router.use("/payments", paymentRouter);
router.use("/availability", availabilityRouter);

export default router;
