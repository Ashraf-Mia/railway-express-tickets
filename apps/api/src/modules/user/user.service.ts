import { ObjectId } from "mongodb"
import { userCollection, type User } from "./user.model.ts"

const loadAllUsers = async (): Promise<User[]> => {
  return userCollection.find().toArray()
}

const updateUserRole = async (userId: string, role: User["role"]) => {
  return userCollection.updateOne(
    { _id: new ObjectId(userId) },
    { $set: { role } }
  )
}

export default {
  loadAllUsers,
  updateUserRole,
}
