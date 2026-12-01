import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";

export type PaymentProvider = "mock" | "sslcommerz";

export type ProviderEnvironment = "test" | "sandbox" | "live";

export type PaymentStatus = "PENDING" | "SUCCEEDED" | "FAILED";

export interface Payment {
  _id?: ObjectId;
  bookingId: ObjectId;

  attempt: number;

  provider: PaymentProvider;
  providerEnvironment: ProviderEnvironment;
  providerIntentId: string;

  amountMinor: number;
  currency: "BDT";

  status: PaymentStatus;

  valId?: string | null;
  providerStatus?: string | null;

  providerEventIds: string[];

  createdAt: Date;
  updatedAt: Date;
}

export const paymentsCollection = db.collection<Payment>("payments");
