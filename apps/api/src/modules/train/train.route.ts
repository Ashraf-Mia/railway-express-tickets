import express from "express";
import trainController from "./train.controller.ts";
export const trainsRouter = express.Router();

trainsRouter.get("/", trainController.getAllTrains);
trainsRouter.post("/", trainController.createTrain);
