import { RecordType, Role } from "@prisma/client";
import { z } from "zod";

export const loginBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const createUserBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.nativeEnum(Role),
});

export const updateUserBodySchema = z
  .object({
    role: z.nativeEnum(Role).optional(),
    isActive: z.boolean().optional(),
    password: z.string().min(8).optional(),
  })
  .refine((d) => d.role !== undefined || d.isActive !== undefined || d.password !== undefined, {
    message: "At least one of role, isActive, or password is required",
  });

export const userIdParamsSchema = z.object({
  id: z.string().cuid(),
});

const amountSchema = z
  .union([
    z.number().positive("Amount must be positive"),
    z.string().regex(/^\d+(\.\d{1,4})?$/, "Amount must be a positive decimal"),
  ])
  .transform((v) => (typeof v === "number" ? v.toFixed(4) : v));

export const createRecordBodySchema = z.object({
  amount: amountSchema,
  type: z.nativeEnum(RecordType),
  category: z.string().min(1).max(128),
  date: z.coerce.date(),
  notes: z.string().max(2000).optional(),
});

export const updateRecordBodySchema = z
  .object({
    amount: amountSchema.optional(),
    type: z.nativeEnum(RecordType).optional(),
    category: z.string().min(1).max(128).optional(),
    date: z.coerce.date().optional(),
    notes: z.string().max(2000).nullable().optional(),
  })
  .refine(
    (d) =>
      d.amount !== undefined ||
      d.type !== undefined ||
      d.category !== undefined ||
      d.date !== undefined ||
      d.notes !== undefined,
    { message: "At least one field is required" },
  );

export const listRecordsQuerySchema = z.object({
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  category: z.string().optional(),
  type: z.nativeEnum(RecordType).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

export const recordIdParamsSchema = z.object({
  id: z.string().cuid(),
});

export const dashboardSummaryQuerySchema = z.object({
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
});
