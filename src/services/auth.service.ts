import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { getEnv } from "../config/env";
import { prisma } from "../lib/prisma";
import { AppError } from "../utils/errors";

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) {
    throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
  }
  if (!user.isActive) {
    throw new AppError(403, "Account is inactive", "FORBIDDEN_INACTIVE");
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
  }

  const { JWT_SECRET } = getEnv();
  const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: "8h" });

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    },
  };
}
