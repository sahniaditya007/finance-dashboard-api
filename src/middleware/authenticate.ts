import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { Role } from "@prisma/client";
import { getEnv } from "../config/env";
import { prisma } from "../lib/prisma";
import { AppError } from "../utils/errors";

type JwtPayload = {
  sub: string;
  role: Role;
};

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new AppError(401, "Missing or invalid Authorization header", "UNAUTHORIZED");
    }
    const token = header.slice("Bearer ".length).trim();
    if (!token) {
      throw new AppError(401, "Missing token", "UNAUTHORIZED");
    }
    const { JWT_SECRET } = getEnv();
    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    } catch {
      throw new AppError(401, "Invalid or expired token", "UNAUTHORIZED");
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, email: true, role: true, isActive: true },
    });
    if (!user) {
      throw new AppError(401, "User not found", "UNAUTHORIZED");
    }
    if (!user.isActive) {
      throw new AppError(403, "Account is inactive", "FORBIDDEN_INACTIVE");
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}
