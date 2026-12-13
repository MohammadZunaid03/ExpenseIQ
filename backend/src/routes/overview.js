import { Router } from "express";
import { getDatabasePool } from "../config/database.js";
import { requireAuth } from "../middleware/requireAuth.js";

const OVERVIEW_QUERY = `
  SELECT
    COALESCE(SUM(amount) FILTER (WHERE type = 'income'), 0)::numeric(12,2) AS "totalIncome",
    COALESCE(SUM(amount) FILTER (WHERE type = 'expense'), 0)::numeric(12,2) AS "totalExpenses",
    COALESCE(SUM(amount) FILTER (
      WHERE type = 'income'
        AND transaction_date >= date_trunc('month', CURRENT_DATE)::date
        AND transaction_date < (date_trunc('month', CURRENT_DATE) + INTERVAL '1 month')::date
    ), 0)::numeric(12,2) AS "monthIncome",
    COALESCE(SUM(amount) FILTER (
      WHERE type = 'expense'
        AND transaction_date >= date_trunc('month', CURRENT_DATE)::date
        AND transaction_date < (date_trunc('month', CURRENT_DATE) + INTERVAL '1 month')::date
    ), 0)::numeric(12,2) AS "monthExpenses",
    COALESCE(SUM(amount) FILTER (
      WHERE type = 'income'
        AND transaction_date >= (date_trunc('month', CURRENT_DATE) - INTERVAL '1 month')::date
        AND transaction_date < date_trunc('month', CURRENT_DATE)::date
    ), 0)::numeric(12,2) AS "previousMonthIncome",
    COALESCE(SUM(amount) FILTER (
      WHERE type = 'expense'
        AND transaction_date >= (date_trunc('month', CURRENT_DATE) - INTERVAL '1 month')::date
        AND transaction_date < date_trunc('month', CURRENT_DATE)::date
    ), 0)::numeric(12,2) AS "previousMonthExpenses"
  FROM transactions
  WHERE user_id = $1
`;

function percentageChange(current, previous) {
  if (previous === 0) return current === 0 ? 0 : null;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export function createOverviewRouter({ getPool = getDatabasePool } = {}) {
  const router = Router();
  router.use(requireAuth);

  router.get("/", async (request, response) => {
    const pool = getPool();
    if (!pool) {
      return response.status(503).json({
        success: false,
        message: "The overview is unavailable because the database is not configured.",
      });
    }

    const result = await pool.query(OVERVIEW_QUERY, [request.user.id]);
    const row = result.rows[0] || {};
    const totalIncome = Number(row.totalIncome || 0);
    const totalExpenses = Number(row.totalExpenses || 0);
    const monthIncome = Number(row.monthIncome || 0);
    const monthExpenses = Number(row.monthExpenses || 0);
    const previousMonthIncome = Number(row.previousMonthIncome || 0);
    const previousMonthExpenses = Number(row.previousMonthExpenses || 0);

    return response.status(200).json({
      success: true,
      overview: {
        totalBalance: (totalIncome - totalExpenses).toFixed(2),
        monthIncome: monthIncome.toFixed(2),
        monthExpenses: monthExpenses.toFixed(2),
        incomeChange: percentageChange(monthIncome, previousMonthIncome),
        expenseChange: percentageChange(monthExpenses, previousMonthExpenses),
      },
    });
  });

  router.get("/weekly-spending", async (request, response) => {
    const pool = getPool();
    if (!pool) {
      return response.status(503).json({
        success: false,
        message: "Weekly spending is unavailable because the database is not configured.",
      });
    }

    const result = await pool.query(`
      WITH weeks AS (
        SELECT generate_series(
          date_trunc('week', CURRENT_DATE) - INTERVAL '3 weeks',
          date_trunc('week', CURRENT_DATE),
          INTERVAL '1 week'
        )::date AS week_start
      )
      SELECT
        weeks.week_start AS "weekStart",
        COALESCE(SUM(transactions.amount), 0)::numeric(12,2) AS "totalSpent"
      FROM weeks
      LEFT JOIN transactions
        ON transactions.user_id = $1
        AND transactions.type = 'expense'
        AND transactions.transaction_date >= weeks.week_start
        AND transactions.transaction_date < weeks.week_start + INTERVAL '1 week'
      GROUP BY weeks.week_start
      ORDER BY weeks.week_start
    `, [request.user.id]);

    return response.status(200).json({
      success: true,
      weeks: result.rows.map((row) => ({
        weekStart: typeof row.weekStart === "string"
          ? row.weekStart.slice(0, 10)
          : row.weekStart.toISOString().slice(0, 10),
        totalSpent: String(row.totalSpent || "0.00"),
      })),
    });
  });


  router.get("/category-spending", async (request, response) => {
    const pool = getPool();
    if (!pool) {
      return response.status(503).json({
        success: false,
        message: "Category analytics are unavailable because the database is not configured.",
      });
    }

    const [categoryResult, trendResult] = await Promise.all([
      pool.query(`
        SELECT
          COALESCE(categories.name, 'Uncategorised') AS "categoryName",
          COALESCE(categories.color, '#64748b') AS color,
          COALESCE(SUM(transactions.amount), 0)::numeric(12,2) AS amount
        FROM transactions
        LEFT JOIN categories
          ON categories.id = transactions.category_id
          AND (categories.user_id = transactions.user_id OR categories.user_id IS NULL)
          AND categories.type = 'expense'
        WHERE transactions.user_id = $1
          AND transactions.type = 'expense'
          AND transactions.transaction_date >= date_trunc('month', CURRENT_DATE)::date
          AND transactions.transaction_date < (date_trunc('month', CURRENT_DATE) + INTERVAL '1 month')::date
        GROUP BY COALESCE(categories.name, 'Uncategorised'), COALESCE(categories.color, '#64748b')
        ORDER BY SUM(transactions.amount) DESC
      `, [request.user.id]),
      pool.query(`
        WITH months AS (
          SELECT generate_series(
            date_trunc('month', CURRENT_DATE) - INTERVAL '5 months',
            date_trunc('month', CURRENT_DATE),
            INTERVAL '1 month'
          )::date AS month_start
        )
        SELECT
          months.month_start AS "monthStart",
          COALESCE(SUM(transactions.amount) FILTER (WHERE transactions.type = 'income'), 0)::numeric(12,2) AS income,
          COALESCE(SUM(transactions.amount) FILTER (WHERE transactions.type = 'expense'), 0)::numeric(12,2) AS expenses
        FROM months
        LEFT JOIN transactions
          ON transactions.user_id = $1
          AND transactions.transaction_date >= months.month_start
          AND transactions.transaction_date < months.month_start + INTERVAL '1 month'
        GROUP BY months.month_start
        ORDER BY months.month_start
      `, [request.user.id]),
    ]);

    return response.status(200).json({
      success: true,
      categories: categoryResult.rows.map((row) => ({
        categoryName: row.categoryName,
        color: row.color,
        amount: String(row.amount || "0.00"),
      })),
      months: trendResult.rows.map((row) => ({
        monthStart: typeof row.monthStart === "string"
          ? row.monthStart.slice(0, 10)
          : row.monthStart.toISOString().slice(0, 10),
        income: String(row.income || "0.00"),
        expenses: String(row.expenses || "0.00"),
      })),
    });
  });

  return router;
}

export default createOverviewRouter();
