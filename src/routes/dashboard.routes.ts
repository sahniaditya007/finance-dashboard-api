import { Role } from "@prisma/client";
import { Router } from "express";
import * as dashboardController from "../controllers/dashboard.controller";
import { authenticate } from "../middleware/authenticate";
import { requireRoles } from "../middleware/requireRoles";
import { validate } from "../middleware/validate";
import { dashboardSummaryQuerySchema } from "../validation/schemas";

const router = Router();

router.get(
  "/summary",
  authenticate,
  requireRoles(Role.VIEWER, Role.ANALYST, Role.ADMIN),
  validate({ query: dashboardSummaryQuerySchema }),
  dashboardController.summary,
);

export default router;
