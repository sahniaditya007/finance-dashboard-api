import bcrypt from "bcrypt";
import type { Role } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AppError } from "../utils/errors";

const publicUserSelect = {
  id: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
} as const;

export async function createUser(data: { email: string; password: string; role: Role }) {
  const passwordHash = await bcrypt.hash(data.password, 10);
  try {
    return await prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        passwordHash,
        role: data.role,
      },
      select: publicUserSelect,
    });
  } catch (e: unknown) {
    if (isPrismaUnique(e)) {
      throw new AppError(409, "Email already registered", "DUPLICATE_EMAIL");
    }
    throw e;
  }
}

export async function listUsers() {
  return prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: publicUserSelect,
  });
}

export async function updateUser(
  id: string,
  data: { role?: Role; isActive?: boolean; password?: string },
) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, "User not found", "NOT_FOUND");
  }

  const passwordHash = data.password ? await bcrypt.hash(data.password, 10) : undefined;

  return prisma.user.update({
    where: { id },
    data: {
      ...(data.role !== undefined && { role: data.role }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      ...(passwordHash !== undefined && { passwordHash }),
    },
    select: publicUserSelect,
  });
}

export async function getUserById(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: publicUserSelect,
  });
  if (!user) {
    throw new AppError(404, "User not found", "NOT_FOUND");
  }
  return user;
}

function isPrismaUnique(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && (err as { code: string }).code === "P2002";
}
