import { Role } from "@prisma/client";
import { Router } from "express";
import * as recordsController from "../controllers/records.controller";
import { authenticate } from "../middleware/authenticate";
import { requireRoles } from "../middleware/requireRoles";
import { validate } from "../middleware/validate";
import {
  createRecordBodySchema,
  listRecordsQuerySchema,
  recordIdParamsSchema,
  updateRecordBodySchema,
} from "../validation/schemas";

const router = Router();

router.get(
  "/",
  authenticate,
  requireRoles(Role.ANALYST, Role.ADMIN),
  validate({ query: listRecordsQuerySchema }),
  recordsController.listRecords,
);

router.get(
  "/:id",
  authenticate,
  requireRoles(Role.ANALYST, Role.ADMIN),
  validate({ params: recordIdParamsSchema }),
  recordsController.getRecord,
);

router.post(
  "/",
  authenticate,
  requireRoles(Role.ADMIN),
  validate({ body: createRecordBodySchema }),
  recordsController.createRecord,
);

router.patch(
  "/:id",
  authenticate,
  requireRoles(Role.ADMIN),
  validate({ params: recordIdParamsSchema, body: updateRecordBodySchema }),
  recordsController.updateRecord,
);

router.delete(
  "/:id",
  authenticate,
  requireRoles(Role.ADMIN),
  validate({ params: recordIdParamsSchema }),
  recordsController.removeRecord,
);

export default router;
