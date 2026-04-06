import { Role } from "@prisma/client";
import { Router } from "express";
import * as usersController from "../controllers/users.controller";
import { authenticate } from "../middleware/authenticate";
import { requireRoles } from "../middleware/requireRoles";
import { validate } from "../middleware/validate";
import {
  createUserBodySchema,
  updateUserBodySchema,
  userIdParamsSchema,
} from "../validation/schemas";

const router = Router();

router.get("/me", authenticate, usersController.me);

router.post(
  "/",
  authenticate,
  requireRoles(Role.ADMIN),
  validate({ body: createUserBodySchema }),
  usersController.createUser,
);

router.get("/", authenticate, requireRoles(Role.ADMIN), usersController.listUsers);

router.patch(
  "/:id",
  authenticate,
  requireRoles(Role.ADMIN),
  validate({ params: userIdParamsSchema, body: updateUserBodySchema }),
  usersController.updateUser,
);

export default router;
