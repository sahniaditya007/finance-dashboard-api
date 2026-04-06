import * as authService from "../services/auth.service";
import { asyncHandler } from "../utils/asyncHandler";

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  const result = await authService.login(email, password);
  res.json(result);
});
