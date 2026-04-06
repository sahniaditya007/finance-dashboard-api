import type { Role } from "@prisma/client";
import * as userService from "../services/user.service";
import { asyncHandler } from "../utils/asyncHandler";

export const createUser = asyncHandler(async (req, res) => {
  const body = req.body as { email: string; password: string; role: Role };
  const user = await userService.createUser(body);
  res.status(201).json({ user });
});

export const listUsers = asyncHandler(async (_req, res) => {
  const users = await userService.listUsers();
  res.json({ users });
});

export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params as { id: string };
  const body = req.body as {
    role?: Role;
    isActive?: boolean;
    password?: string;
  };
  const user = await userService.updateUser(id, body);
  res.json({ user });
});

export const me = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.user!.id);
  res.json({ user });
});
