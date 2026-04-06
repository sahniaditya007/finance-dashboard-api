import { Prisma, RecordType, type Role } from "@prisma/client";
import { prisma } from "../lib/prisma";

export type DateRange = { from?: Date; to?: Date };

function buildWhere(range: DateRange): Prisma.FinancialRecordWhereInput {
  const where: Prisma.FinancialRecordWhereInput = {};
  if (range.from || range.to) {
    where.date = {};
    if (range.from) where.date.gte = range.from;
    if (range.to) where.date.lte = range.to;
  }
  return where;
}

export async function getDashboardSummary(viewerRole: Role, range: DateRange) {
  const where = buildWhere(range);

  const [incomeAgg, expenseAgg, incomeByCat, expenseByCat, recentRows, monthlyTrendRows, weeklyTrendRows] =
    await Promise.all([
    prisma.financialRecord.aggregate({
      where: { ...where, type: RecordType.INCOME },
      _sum: { amount: true },
    }),
    prisma.financialRecord.aggregate({
      where: { ...where, type: RecordType.EXPENSE },
      _sum: { amount: true },
    }),
    prisma.financialRecord.groupBy({
      by: ["category"],
      where: { ...where, type: RecordType.INCOME },
      _sum: { amount: true },
    }),
    prisma.financialRecord.groupBy({
      by: ["category"],
      where: { ...where, type: RecordType.EXPENSE },
      _sum: { amount: true },
    }),
    prisma.financialRecord.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 10,
      select: {
        id: true,
        amount: true,
        type: true,
        category: true,
        date: true,
        notes: true,
        createdAt: true,
      },
    }),
    prisma.$queryRaw<
      Array<{ bucket: Date; type: RecordType; total: Prisma.Decimal }>
    >`
      SELECT date_trunc('month', "date") AS bucket, "type", SUM("amount") AS total
      FROM "financial_records"
      WHERE 1=1
        ${range.from ? Prisma.sql`AND "date" >= ${range.from}` : Prisma.empty}
        ${range.to ? Prisma.sql`AND "date" <= ${range.to}` : Prisma.empty}
      GROUP BY 1, "type"
      ORDER BY 1 ASC
    `,
    prisma.$queryRaw<
      Array<{ bucket: Date; type: RecordType; total: Prisma.Decimal }>
    >`
      SELECT date_trunc('week', "date") AS bucket, "type", SUM("amount") AS total
      FROM "financial_records"
      WHERE 1=1
        ${range.from ? Prisma.sql`AND "date" >= ${range.from}` : Prisma.empty}
        ${range.to ? Prisma.sql`AND "date" <= ${range.to}` : Prisma.empty}
      GROUP BY 1, "type"
      ORDER BY 1 ASC
    `,
  ]);

  const incomeTotal = incomeAgg._sum.amount?.toString() ?? "0";
  const expenseTotal = expenseAgg._sum.amount?.toString() ?? "0";
  const net = new Prisma.Decimal(incomeTotal).minus(new Prisma.Decimal(expenseTotal)).toString();

  const categoryMap = new Map<
    string,
    { category: string; incomeTotal: string; expenseTotal: string }
  >();
  for (const row of incomeByCat) {
    const key = row.category;
    const cur = categoryMap.get(key) ?? { category: key, incomeTotal: "0", expenseTotal: "0" };
    cur.incomeTotal = row._sum.amount?.toString() ?? "0";
    categoryMap.set(key, cur);
  }
  for (const row of expenseByCat) {
    const key = row.category;
    const cur = categoryMap.get(key) ?? { category: key, incomeTotal: "0", expenseTotal: "0" };
    cur.expenseTotal = row._sum.amount?.toString() ?? "0";
    categoryMap.set(key, cur);
  }
  const byCategory = [...categoryMap.values()].sort((a, b) => a.category.localeCompare(b.category));

  function buildTrends(
    rows: Array<{ bucket: Date; type: RecordType; total: Prisma.Decimal }>,
    periodKey: (d: Date) => string,
  ) {
    const map = new Map<string, { period: string; income: string; expense: string }>();
    for (const row of rows) {
      const d = new Date(row.bucket);
      const period = periodKey(d);
      const cur = map.get(period) ?? { period, income: "0", expense: "0" };
      const t = row.type as string;
      if (t === RecordType.INCOME || t === "INCOME") {
        cur.income = row.total.toString();
      } else {
        cur.expense = row.total.toString();
      }
      map.set(period, cur);
    }
    return [...map.values()].sort((a, b) => a.period.localeCompare(b.period));
  }

  const monthlyTrends = buildTrends(monthlyTrendRows, (d) =>
    `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`,
  );
  const weeklyTrends = buildTrends(weeklyTrendRows, (d) => d.toISOString().slice(0, 10));

  const recentActivity =
    viewerRole === "VIEWER"
      ? recentRows.map((r) => ({
          category: r.category,
          type: r.type,
          date: r.date.toISOString().slice(0, 10),
        }))
      : recentRows.map((r) => ({
          id: r.id,
          amount: r.amount.toString(),
          type: r.type,
          category: r.category,
          date: r.date.toISOString().slice(0, 10),
          notes: r.notes,
          createdAt: r.createdAt.toISOString(),
        }));

  return {
    totalIncome: incomeTotal,
    totalExpenses: expenseTotal,
    netBalance: net,
    byCategory,
    monthlyTrends,
    weeklyTrends,
    recentActivity,
  };
}
