import type { Request, Response } from "express"
import trainService from "./train.service.ts"

const getAllTrains = async (req: Request, res: Response) => {
  const createdBy = typeof req.query.createdBy === "string" ? req.query.createdBy : undefined
  const trains = await trainService.loadAllTrains(createdBy)
  res.send({ data: trains })
}

const createTrain = async (req: Request, res: Response) => {
  const { number, name, type, capacity, active, createdBy } = req.body

  if (!number || !name || !type || capacity === undefined || !createdBy) {
    return res.status(400).send({ message: "Missing required fields" })
  }

  const result = await trainService.createTrain({
    number: String(number),
    name: String(name),
    type: String(type),
    capacity: Number(capacity),
    active: active === false || active === "false" ? false : true,
    createdBy: String(createdBy),
  })

  res.status(201).send({ message: "Train created", id: result.insertedId })
}

export default {
  getAllTrains,
  createTrain,
}
