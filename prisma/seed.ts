import "dotenv/config";
import { PrismaClient, RecordType, Role } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Password123!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      passwordHash,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: "analyst@example.com" },
    update: {},
    create: {
      email: "analyst@example.com",
      passwordHash,
      role: Role.ANALYST,
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: "viewer@example.com" },
    update: {},
    create: {
      email: "viewer@example.com",
      passwordHash,
      role: Role.VIEWER,
      isActive: true,
    },
  });

  const count = await prisma.financialRecord.count();
  if (count === 0) {
    const baseDate = new Date("2025-01-15T00:00:00.000Z");
    await prisma.financialRecord.createMany({
      data: [
        {
          amount: "5000.00",
          type: RecordType.INCOME,
          category: "Salary",
          date: baseDate,
          notes: "January pay",
        },
        {
          amount: "1200.50",
          type: RecordType.EXPENSE,
          category: "Housing",
          date: new Date("2025-01-20T00:00:00.000Z"),
          notes: "Rent",
        },
        {
          amount: "350.25",
          type: RecordType.EXPENSE,
          category: "Food",
          date: new Date("2025-02-05T00:00:00.000Z"),
        },
        {
          amount: "800.00",
          type: RecordType.INCOME,
          category: "Freelance",
          date: new Date("2025-02-10T00:00:00.000Z"),
        },
      ],
    });
  }

  console.log("Seed complete. Users share password: Password123!");
  console.log("Admin id:", admin.id);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
