import { Prisma, RecordType } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AppError } from "../utils/errors";

const recordSelect = {
  id: true,
  amount: true,
  type: true,
  category: true,
  date: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
} as const;

function serializeRecord<T extends { amount: Prisma.Decimal }>(row: T) {
  return {
    ...row,
    amount: row.amount.toString(),
  };
}

export async function createRecord(data: {
  amount: string;
  type: RecordType;
  category: string;
  date: Date;
  notes?: string;
}) {
  const row = await prisma.financialRecord.create({
    data: {
      amount: data.amount,
      type: data.type,
      category: data.category,
      date: data.date,
      notes: data.notes,
    },
    select: recordSelect,
  });
  return serializeRecord(row);
}

export async function updateRecord(
  id: string,
  data: Partial<{ amount: string; type: RecordType; category: string; date: Date; notes: string | null }>,
) {
  try {
    const row = await prisma.financialRecord.update({
      where: { id },
      data: {
        ...(data.amount !== undefined && { amount: data.amount }),
        ...(data.type !== undefined && { type: data.type }),
        ...(data.category !== undefined && { category: data.category }),
        ...(data.date !== undefined && { date: data.date }),
        ...(data.notes !== undefined && { notes: data.notes }),
      },
      select: recordSelect,
    });
    return serializeRecord(row);
  } catch (e: unknown) {
    if (isNotFound(e)) {
      throw new AppError(404, "Record not found", "NOT_FOUND");
    }
    throw e;
  }
}

export async function deleteRecord(id: string) {
  try {
    await prisma.financialRecord.delete({ where: { id } });
  } catch (e: unknown) {
    if (isNotFound(e)) {
      throw new AppError(404, "Record not found", "NOT_FOUND");
    }
    throw e;
  }
}

export async function getRecordById(id: string) {
  const row = await prisma.financialRecord.findUnique({
    where: { id },
    select: recordSelect,
  });
  if (!row) {
    throw new AppError(404, "Record not found", "NOT_FOUND");
  }
  return serializeRecord(row);
}

export async function listRecords(filters: {
  fromDate?: Date;
  toDate?: Date;
  category?: string;
  type?: RecordType;
  limit: number;
  offset: number;
}) {
  const where: Prisma.FinancialRecordWhereInput = {};
  if (filters.fromDate || filters.toDate) {
    where.date = {};
    if (filters.fromDate) where.date.gte = filters.fromDate;
    if (filters.toDate) where.date.lte = filters.toDate;
  }
  if (filters.category) {
    where.category = filters.category;
  }
  if (filters.type) {
    where.type = filters.type;
  }

  const [items, total] = await Promise.all([
    prisma.financialRecord.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: filters.limit,
      skip: filters.offset,
      select: recordSelect,
    }),
    prisma.financialRecord.count({ where }),
  ]);

  return {
    items: items.map(serializeRecord),
    total,
    limit: filters.limit,
    offset: filters.offset,
  };
}

function isNotFound(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && (err as { code: string }).code === "P2025";
}
