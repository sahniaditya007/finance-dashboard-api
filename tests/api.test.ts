import request from "supertest";
import { createApp } from "../src/app";

const app = createApp();

describe("Finance Dashboard API", () => {
  it("GET /health returns ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("rejects invalid login", async () => {
    const res = await request(app).post("/auth/login").send({
      email: "viewer@example.com",
      password: "wrong-password",
    });
    expect(res.status).toBe(401);
    expect(res.body.error?.code).toBeDefined();
  });

  it("viewer cannot list records", async () => {
    const login = await request(app).post("/auth/login").send({
      email: "viewer@example.com",
      password: "Password123!",
    });
    expect(login.status).toBe(200);
    const token = login.body.token as string;

    const res = await request(app).get("/records").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it("viewer dashboard summary redacts recent activity", async () => {
    const login = await request(app).post("/auth/login").send({
      email: "viewer@example.com",
      password: "Password123!",
    });
    const token = login.body.token as string;

    const res = await request(app).get("/dashboard/summary").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("totalIncome");
    expect(res.body).toHaveProperty("byCategory");
    expect(Array.isArray(res.body.recentActivity)).toBe(true);
    if (res.body.recentActivity.length > 0) {
      const row = res.body.recentActivity[0];
      expect(row).not.toHaveProperty("amount");
      expect(row).toHaveProperty("category");
      expect(row).toHaveProperty("type");
      expect(row).toHaveProperty("date");
    }
  });

  it("admin can create a record", async () => {
    const login = await request(app).post("/auth/login").send({
      email: "admin@example.com",
      password: "Password123!",
    });
    const token = login.body.token as string;

    const res = await request(app)
      .post("/records")
      .set("Authorization", `Bearer ${token}`)
      .send({
        amount: "42.50",
        type: "EXPENSE",
        category: "TestCategory",
        date: "2025-03-01",
        notes: "integration test",
      });
    expect(res.status).toBe(201);
    expect(Number(res.body.record.amount)).toBeCloseTo(42.5, 4);
    expect(res.body.record.category).toBe("TestCategory");
  });
});
