import { ObjectId } from "mongodb"
import { db } from "../../config/db.ts"

export interface User {
  _id?: ObjectId
  name: string
  email: string
  role: "customer" | "operator" | "admin"
}

export const userCollection = db.collection<User>("user")
