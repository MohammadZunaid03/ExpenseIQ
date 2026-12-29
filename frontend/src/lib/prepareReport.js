import { fetchAllTransactions } from "./fetchAllTransactions.js";

export async function prepareReport({ loadTransactions, loadCategories, loadAnalytics }) {
  const [transactions, categoryResult, analytics] = await Promise.all([
    fetchAllTransactions(loadTransactions),
    loadCategories(),
    loadAnalytics(),
  ]);
  if (!Array.isArray(categoryResult?.categories) || !Array.isArray(analytics?.categories) || !Array.isArray(analytics?.months)) {
    throw new TypeError("The report API returned incomplete data.");
  }
  const names = new Map(categoryResult.categories.map((category) => [category.id, category.name]));
  return {
    categories: analytics.categories,
    months: analytics.months,
    transactions: transactions.map((transaction) => ({
      ...transaction,
      categoryName: names.get(transaction.categoryId) || "Uncategorised",
    })),
  };
}
