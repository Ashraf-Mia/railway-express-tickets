import type { Request, Response } from "express"
import userService from "./user.service.ts"

const getAllUsers = async (req: Request, res: Response) => {
  const users = await userService.loadAllUsers()
  res.send({ data: users })
}

const changeUserRole = async (req: Request, res: Response) => {
  const userId = String(req.params.id)
  const role = req.body.role

  const allowedRoles = ["customer", "operator", "admin"]
  if (!allowedRoles.includes(role)) {
    return res.status(400).send({ message: "Invalid role" })
  }

  await userService.updateUserRole(userId, role)

  res.send({ message: "User role updated" })
}

export default {
  getAllUsers,
  changeUserRole,
}
