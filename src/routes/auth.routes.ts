import { Router } from "express";
import * as authController from "../controllers/auth.controller";
import { validate } from "../middleware/validate";
import { loginBodySchema } from "../validation/schemas";

const router = Router();

router.post("/login", validate({ body: loginBodySchema }), authController.login);

export default router;
