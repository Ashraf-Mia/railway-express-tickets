import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export interface TrainStop {
  stationId: ObjectId;
  sequence: number;
  arrivalMinutes: number | null;
  departureMinutes: number | null;
  dayOffset: number;
}

export interface Train {
  _id?: ObjectId;
  number: string;
  name: string;
  type: string;
  active: boolean;
  capacity: number;
  stops: TrainStop[];
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export const trainCollection = db.collection<Train>("trains");
