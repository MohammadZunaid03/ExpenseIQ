import { Router } from "express";
import { getDatabasePool } from "../config/database.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { isValidSavingsGoalId, validateSavingsGoal } from "../utils/validateSavingsGoal.js";

const SELECT_GOALS = `SELECT id, name, target_amount AS "targetAmount",
  current_amount AS "currentAmount", target_date AS "targetDate",
  created_at AS "createdAt", updated_at AS "updatedAt"
  FROM savings_goals`;

export function createSavingsGoalsRouter({ getPool = getDatabasePool } = {}) {
  const router = Router();
  router.use(requireAuth);

  router.get("/", async (request, response) => {
    const pool = getPool();
    if (!pool) return response.status(503).json({ success: false, message: "Savings goals are unavailable because the database is not configured." });
    const result = await pool.query(
      SELECT_GOALS + " WHERE user_id = $1 ORDER BY target_date ASC NULLS LAST, created_at DESC",
      [request.user.id],
    );
    const goals = result.rows.map((row) => {
      const target = Number(row.targetAmount);
      const current = Number(row.currentAmount);
      return {
        ...row,
        targetAmount: String(row.targetAmount),
        currentAmount: String(row.currentAmount),
        remainingAmount: Math.max(target - current, 0).toFixed(2),
        percentComplete: target > 0 ? Math.min(Math.round((current / target) * 100), 100) : 0,
      };
    });
    return response.status(200).json({ success: true, goals });
  });

  router.post("/", async (request, response) => {
    const validation = validateSavingsGoal(request.body);
    if (!validation.isValid) return response.status(400).json({ success: false, message: "Please correct the savings goal details.", errors: validation.errors });
    const pool = getPool();
    if (!pool) return response.status(503).json({ success: false, message: "Savings goals are unavailable because the database is not configured." });
    const { name, targetAmount, currentAmount, targetDate } = validation.value;
    const result = await pool.query(
      "INSERT INTO savings_goals (user_id, name, target_amount, current_amount, target_date) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [request.user.id, name, targetAmount, currentAmount, targetDate],
    );
    return response.status(201).json({ success: true, message: "Savings goal created.", goalId: result.rows[0].id });
  });

  router.put("/:id", async (request, response) => {
    if (!isValidSavingsGoalId(request.params.id)) return response.status(400).json({ success: false, message: "Savings goal ID is invalid." });
    const validation = validateSavingsGoal(request.body);
    if (!validation.isValid) return response.status(400).json({ success: false, message: "Please correct the savings goal details.", errors: validation.errors });
    const pool = getPool();
    if (!pool) return response.status(503).json({ success: false, message: "Savings goals are unavailable because the database is not configured." });
    const { name, targetAmount, currentAmount, targetDate } = validation.value;
    const result = await pool.query(
      "UPDATE savings_goals SET name = $1, target_amount = $2, current_amount = $3, target_date = $4, updated_at = NOW() WHERE id = $5 AND user_id = $6 RETURNING id",
      [name, targetAmount, currentAmount, targetDate, request.params.id, request.user.id],
    );
    if (!result.rowCount) return response.status(404).json({ success: false, message: "Savings goal not found." });
    return response.status(200).json({ success: true, message: "Savings goal updated." });
  });

  router.delete("/:id", async (request, response) => {
    if (!isValidSavingsGoalId(request.params.id)) return response.status(400).json({ success: false, message: "Savings goal ID is invalid." });
    const pool = getPool();
    if (!pool) return response.status(503).json({ success: false, message: "Savings goals are unavailable because the database is not configured." });
    const result = await pool.query(
      "DELETE FROM savings_goals WHERE id = $1 AND user_id = $2 RETURNING id",
      [request.params.id, request.user.id],
    );
    if (!result.rowCount) return response.status(404).json({ success: false, message: "Savings goal not found." });
    return response.status(200).json({ success: true, message: "Savings goal deleted." });
  });

  return router;
}

export default createSavingsGoalsRouter();
