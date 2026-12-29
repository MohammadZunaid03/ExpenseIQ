import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { activityHistory, parseHistoryPage } from "../services/activityHistory.js";

export function createActivityRouter({ history = activityHistory } = {}) {
  const router = Router();
  router.use(requireAuth);
  router.get("/", async (request, response) => {
    const pagination = parseHistoryPage(request.query);
    if (!pagination) return response.status(400).json({ success: false, message: "Invalid pagination." });
    try {
      const result = await history.list(request.user.id, pagination);
      return response.json({ success: true, ...result });
    } catch {
      return response.status(503).json({ success: false, message: "Activity history is temporarily unavailable." });
    }
  });
  return router;
}

export default createActivityRouter();
