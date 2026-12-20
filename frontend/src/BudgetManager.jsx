import { useEffect, useState } from "react";
import { useLanguage } from "./LanguageContext.jsx";
import {
  createBudget,
  deleteBudget,
  getBudgets,
  getCategories,
  updateBudget,
} from "./lib/api.js";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function dateOnly(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function monthRange() {
  const now = new Date();
  return {
    periodStart: dateOnly(new Date(now.getFullYear(), now.getMonth(), 1)),
    periodEnd: dateOnly(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
}

function emptyForm() {
  return { name: "", amountLimit: "", ...monthRange(), categoryId: "" };
}

function formatDate(value) {
  return new Date(value + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function BudgetManager() {
  const { t } = useLanguage();
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [budgetResult, categoryResult] = await Promise.all([getBudgets(), getCategories()]);
      setBudgets(budgetResult.budgets || []);
      setCategories((categoryResult.categories || []).filter((category) => category.type === "expense"));
    } catch (loadError) {
      setError(loadError.message || "Could not load your budgets.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const reloadCategories = () => getCategories()
      .then((result) => setCategories((result.categories || []).filter((category) => category.type === "expense")))
      .catch(() => setCategories([]));
    window.addEventListener("expenseiq:categories-changed", reloadCategories);
    return () => window.removeEventListener("expenseiq:categories-changed", reloadCategories);
  }, []);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm());
    setFormOpen(true);
    setError("");
    setNotice("");
  }

  function openEdit(budget) {
    setEditingId(budget.id);
    setForm({
      name: budget.name,
      amountLimit: String(budget.amountLimit),
      periodStart: String(budget.periodStart).slice(0, 10),
      periodEnd: String(budget.periodEnd).slice(0, 10),
      categoryId: budget.categoryId || "",
    });
    setFormOpen(true);
    setError("");
    setNotice("");
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!form.name.trim()) return setError("Enter a name for this budget.");
    if (!Number.isFinite(Number(form.amountLimit)) || Number(form.amountLimit) <= 0) {
      return setError("Enter a budget limit greater than zero.");
    }
    if (!form.periodStart || !form.periodEnd || form.periodEnd < form.periodStart) {
      return setError("Choose a valid date range. The end date must not be before the start date.");
    }

    setSaving(true);
    try {
      const details = {
        name: form.name.trim(),
        amountLimit: form.amountLimit,
        periodStart: form.periodStart,
        periodEnd: form.periodEnd,
        categoryId: form.categoryId || null,
      };
      if (editingId) {
        await updateBudget(editingId, details);
        setNotice("Budget updated.");
      } else {
        await createBudget(details);
        setNotice("Budget created.");
      }
      setFormOpen(false);
      setEditingId(null);
      await loadData();
    } catch (saveError) {
      setError(saveError.message || "Could not save this budget.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(budget) {
    if (!window.confirm("Delete the budget '" + budget.name + "'?")) return;
    setDeletingId(budget.id);
    setError("");
    setNotice("");
    try {
      await deleteBudget(budget.id);
      setNotice("Budget deleted.");
      await loadData();
    } catch (deleteError) {
      setError(deleteError.message || "Could not delete this budget.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="panel budget-manager-panel" id="budgets">
      <div className="panel-heading">
        <div>
          <h3>{t("Your budgets")}</h3>
          <p>{t("Live spending against your saved limits")}</p>
        </div>
        <button className="primary-button" type="button" onClick={openCreate}>{t("＋ Add budget")}</button>
      </div>

      {notice && <p className="transaction-notice" role="status">{t(notice)}</p>}
      {error && (
        <div className="transaction-error" role="alert">
          <span>{t(error)}</span>
          <button type="button" onClick={loadData}>{t("Retry")}</button>
        </div>
      )}

      {formOpen && (
        <form className="transaction-form" onSubmit={handleSubmit}>
          <div className="transaction-form-heading">
            <h4>{t(editingId ? "Edit budget" : "Create a budget")}</h4>
            <span>{t("Track total or category-specific expenses")}</span>
          </div>
          <div className="transaction-form-grid">
            <label className="transaction-field-wide">
              <span>{t("Budget name *")}</span>
              <input name="name" value={form.name} onChange={handleChange} maxLength="120" placeholder={t("e.g. Monthly essentials")} required />
            </label>
            <label>
              <span>{t("Limit (₹) *")}</span>
              <input name="amountLimit" type="number" min="0.01" step="0.01" value={form.amountLimit} onChange={handleChange} placeholder={t("12000")} required />
            </label>
            <label>
              <span>{t("Expense category")}</span>
              <select name="categoryId" value={form.categoryId} onChange={handleChange}>
                <option value="">{t("All expense categories")}</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label>
              <span>{t("Start date *")}</span>
              <input name="periodStart" type="date" value={form.periodStart} onChange={handleChange} required />
            </label>
            <label>
              <span>{t("End date *")}</span>
              <input name="periodEnd" type="date" min={form.periodStart} value={form.periodEnd} onChange={handleChange} required />
            </label>
          </div>
          <div className="transaction-form-actions">
            <button className="secondary-button" type="button" disabled={saving} onClick={() => setFormOpen(false)}>{t("Cancel")}</button>
            <button className="primary-button" type="submit" disabled={saving}>{t(saving ? "Saving…" : editingId ? "Save changes" : "Create budget")}</button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="transaction-state" role="status">{t("Loading budgets…")}</p>
      ) : budgets.length === 0 ? (
        <div className="transaction-empty">
          <strong>{t("No budgets yet")}</strong>
          <p>{t("Create a spending limit to start tracking your expenses.")}</p>
          <button className="text-button" type="button" onClick={openCreate}>{t("Create your first budget")}</button>
        </div>
      ) : (
        <div className="budget-list">
          {budgets.map((budget) => {
            const spent = Number(budget.spent);
            const limit = Number(budget.amountLimit);
            const remaining = limit - spent;
            const percent = limit > 0 ? Math.round((spent / limit) * 100) : 0;
            return (
              <article className="budget-item" key={budget.id}>
                <div className="budget-item-heading">
                  <div>
                    <strong>{budget.name}</strong>
                    <span>{t(budget.categoryName || "All expense categories")} · {formatDate(String(budget.periodStart).slice(0, 10))} – {formatDate(String(budget.periodEnd).slice(0, 10))}</span>
                  </div>
                  <div className="budget-item-actions">
                    <button type="button" onClick={() => openEdit(budget)}>{t("Edit")}</button>
                    <button type="button" disabled={deletingId === budget.id} onClick={() => handleDelete(budget)}>{t(deletingId === budget.id ? "Deleting…" : "Delete")}</button>
                  </div>
                </div>
                <div className="budget-item-numbers">
                  <strong>{currency.format(spent)} <span>{t("spent")}</span></strong>
                  <span>{t("of")} {currency.format(limit)}</span>
                </div>
                <div className="budget-progress" role="progressbar" aria-label={budget.name + " usage"} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.min(percent, 100)}>
                  <span className={remaining < 0 ? "over" : ""} style={{ width: Math.min(Math.max(percent, 0), 100) + "%" }} />
                </div>
                <div className="budget-item-footer">
                  <span>{percent}% {t("used")}</span>
                  <strong className={remaining < 0 ? "over-budget" : ""}>{t(remaining < 0 ? "Over by " : "Remaining ")}{currency.format(Math.abs(remaining))}</strong>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default BudgetManager;
