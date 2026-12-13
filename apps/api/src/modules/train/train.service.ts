import { ObjectId } from "mongodb"
import { trainCollection, type Train } from "./train.model.ts"

const loadAllTrains = async (createdBy?: string): Promise<Train[]> => {
  const filter = createdBy ? { createdBy } : {}
  return trainCollection.find(filter).toArray()
}

const createTrain = async (data: {
  number: string
  name: string
  type: string
  capacity: number
  active: boolean
  createdBy: string
}) => {
  const newTrain: Train = {
    number: data.number,
    name: data.name,
    type: data.type,
    capacity: data.capacity,
    active: data.active,
    stops: [],
    createdBy: data.createdBy,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const result = await trainCollection.insertOne(newTrain)
  return result
}

export default {
  loadAllTrains,
  createTrain,
}
