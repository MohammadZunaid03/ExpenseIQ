import { activityHistory } from "../services/activityHistory.js";
import { Router } from "express";
import { getDatabasePool } from "../config/database.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { isValidSavingsGoalId, validateSavingsGoal } from "../utils/validateSavingsGoal.js";
import { validateSavingsContribution } from "../utils/validateSavingsContribution.js";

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
    activityHistory.record({ userId: request.user.id, entityType: "savings_goal", entityId: result.rows[0].id, action: "created" });
    return response.status(201).json({ success: true, message: "Savings goal created.", goalId: result.rows[0].id });
  });


  router.get("/:id/contributions", async (request, response) => {
    if (!isValidSavingsGoalId(request.params.id)) {
      return response.status(400).json({ success: false, message: "Savings goal ID is invalid." });
    }
    const pool = getPool();
    if (!pool) return response.status(503).json({ success: false, message: "Savings contributions are unavailable because the database is not configured." });
    const result = await pool.query(`
      SELECT contributions.id, contributions.amount, contributions.note,
        contributions.contributed_at AS "contributedAt"
      FROM savings_goal_contributions AS contributions
      INNER JOIN savings_goals AS goals
        ON goals.id = contributions.goal_id
        AND goals.user_id = $2
      WHERE contributions.goal_id = $1
        AND contributions.user_id = $2
      ORDER BY contributions.contributed_at DESC, contributions.created_at DESC
    `, [request.params.id, request.user.id]);
    return response.status(200).json({
      success: true,
      contributions: result.rows.map((row) => ({ ...row, amount: String(row.amount) })),
    });
  });

  router.post("/:id/contributions", async (request, response) => {
    if (!isValidSavingsGoalId(request.params.id)) {
      return response.status(400).json({ success: false, message: "Savings goal ID is invalid." });
    }
    const validation = validateSavingsContribution(request.body);
    if (!validation.isValid) {
      return response.status(400).json({ success: false, message: "Please correct the contribution details.", errors: validation.errors });
    }
    const pool = getPool();
    if (!pool) return response.status(503).json({ success: false, message: "Savings contributions are unavailable because the database is not configured." });

    const result = await pool.query(`
      WITH owned_goal AS MATERIALIZED (
        SELECT id, target_amount, current_amount
        FROM savings_goals
        WHERE id = $1 AND user_id = $2
        FOR UPDATE
      ),
      inserted AS (
        INSERT INTO savings_goal_contributions (goal_id, user_id, amount, note)
        SELECT id, $2, $3, $4
        FROM owned_goal
        WHERE current_amount + $3 <= target_amount
        RETURNING id, goal_id, amount, note, contributed_at
      ),
      updated_goal AS (
        UPDATE savings_goals
        SET current_amount = savings_goals.current_amount + inserted.amount,
            updated_at = NOW()
        FROM inserted
        WHERE savings_goals.id = inserted.goal_id
          AND savings_goals.user_id = $2
        RETURNING savings_goals.id
      )
      SELECT
        EXISTS (SELECT 1 FROM owned_goal) AS "goalExists",
        inserted.id AS id,
        inserted.amount AS amount,
        inserted.note AS note,
        inserted.contributed_at AS "contributedAt",
        EXISTS (SELECT 1 FROM updated_goal) AS "goalUpdated"
      FROM (SELECT 1) AS anchor
      LEFT JOIN inserted ON TRUE
    `, [request.params.id, request.user.id, validation.value.amount, validation.value.note]);

    const contribution = result.rows[0];
    if (!contribution?.goalExists) {
      return response.status(404).json({ success: false, message: "Savings goal not found." });
    }
    if (!contribution.id || !contribution.goalUpdated) {
      return response.status(400).json({ success: false, message: "This contribution exceeds the remaining goal amount." });
    }
    activityHistory.record({ userId: request.user.id, entityType: "savings_goal", entityId: request.params.id, action: "updated" });
    return response.status(201).json({
      success: true,
      message: "Contribution added to your savings goal.",
      contribution: { id: contribution.id, amount: String(contribution.amount), note: contribution.note, contributedAt: contribution.contributedAt },
    });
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
    activityHistory.record({ userId: request.user.id, entityType: "savings_goal", entityId: result.rows[0].id, action: "updated" });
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
    activityHistory.record({ userId: request.user.id, entityType: "savings_goal", entityId: result.rows[0].id, action: "deleted" });
    return response.status(200).json({ success: true, message: "Savings goal deleted." });
  });

  return router;
}

export default createSavingsGoalsRouter();
