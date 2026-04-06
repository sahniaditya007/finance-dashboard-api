import * as dashboardService from "../services/dashboard.service";
import { asyncHandler } from "../utils/asyncHandler";

export const summary = asyncHandler(async (req, res) => {
  const q = req.query as unknown as { fromDate?: Date; toDate?: Date };
  const data = await dashboardService.getDashboardSummary(req.user!.role, {
    from: q.fromDate,
    to: q.toDate,
  });
  res.json(data);
});
