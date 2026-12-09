import express from "express"
import userController from "./user.controller.ts"

export const usersRouter = express.Router()

usersRouter.get("/", userController.getAllUsers)
usersRouter.patch("/:id/role", userController.changeUserRole)
