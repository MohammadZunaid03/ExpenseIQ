import { useEffect, useState } from "react";
import { createSavingsContribution, createSavingsGoal, deleteSavingsGoal, getSavingsContributions, getSavingsGoals, updateSavingsGoal } from "./lib/api.js";
import { validateSavingsGoalForm } from "./lib/savingsGoalValidation.js";
import { useLanguage } from "./LanguageContext.jsx";

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const blankForm = () => ({ name: "", targetAmount: "", currentAmount: "0", targetDate: "" });

function displayDate(value) {
  if (!value) return "No target date";
  return new Date(String(value).slice(0, 10) + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function SavingsGoals({ onActivityChanged = () => {} }) {
  const { t } = useLanguage();
  const [goals, setGoals] = useState([]);
  const [form, setForm] = useState(blankForm);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [contributionGoalId, setContributionGoalId] = useState(null);
  const [contributionForm, setContributionForm] = useState({ amount: "", note: "" });
  const [contributionsByGoal, setContributionsByGoal] = useState({});
  const [historyGoalId, setHistoryGoalId] = useState(null);
  const [contributionLoading, setContributionLoading] = useState(false);
  const [contributionSaving, setContributionSaving] = useState(false);
  const [contributionError, setContributionError] = useState("");

  async function loadGoals() {
    setLoading(true);
    setError("");
    try {
      const result = await getSavingsGoals();
      setGoals(result.goals || []);
    } catch (loadError) {
      setError(loadError.message || "Could not load savings goals.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadGoals(); }, []);

  function openCreate() {
    setEditingId(null);
    setForm(blankForm());
    setFormOpen(true);
    setError("");
    setNotice("");
  }

  function openEdit(goal) {
    setEditingId(goal.id);
    setForm({
      name: goal.name,
      targetAmount: String(goal.targetAmount),
      currentAmount: String(goal.currentAmount),
      targetDate: goal.targetDate ? String(goal.targetDate).slice(0, 10) : "",
    });
    setFormOpen(true);
    setError("");
    setNotice("");
  }

  function change(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    const validationError = validateSavingsGoalForm(form);
    if (validationError) return setError(validationError);
    setSaving(true);
    try {
      const details = { name: form.name.trim(), targetAmount: form.targetAmount, currentAmount: form.currentAmount, targetDate: form.targetDate || null };
      if (editingId) {
        await updateSavingsGoal(editingId, details);
        setNotice("Savings goal updated.");
      } else {
        await createSavingsGoal(details);
        setNotice("Savings goal created.");
      }
      onActivityChanged();
      setFormOpen(false);
      setEditingId(null);
      await loadGoals();
    } catch (saveError) {
      setError(saveError.message || "Could not save this savings goal.");
    } finally {
      setSaving(false);
    }
  }

  async function loadContributionHistory(goalId) {
    setContributionLoading(true);
    setContributionError("");
    try {
      const result = await getSavingsContributions(goalId);
      setContributionsByGoal((current) => ({ ...current, [goalId]: result.contributions || [] }));
      setHistoryGoalId(goalId);
    } catch (historyError) {
      setContributionError(historyError.message || "Could not load contribution history.");
    } finally {
      setContributionLoading(false);
    }
  }

  async function submitContribution(event, goalId) {
    event.preventDefault();
    setContributionError("");
    const amount = contributionForm.amount.trim();
    if (!/^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
      setContributionError("Enter a positive amount with up to two decimal places.");
      return;
    }
    if (contributionForm.note.length > 240) {
      setContributionError("Note must be 240 characters or fewer.");
      return;
    }
    setContributionSaving(true);
    try {
      await createSavingsContribution(goalId, { amount, note: contributionForm.note.trim() || null });
      onActivityChanged();
      setContributionForm({ amount: "", note: "" });
      setContributionGoalId(null);
      await Promise.all([loadGoals(), loadContributionHistory(goalId)]);
      setNotice("Contribution added successfully.");
    } catch (saveError) {
      setContributionError(saveError.message || "Could not add this contribution.");
    } finally {
      setContributionSaving(false);
    }
  }

  async function remove(goal) {
    if (!window.confirm("Delete the savings goal '" + goal.name + "'?")) return;
    setDeletingId(goal.id);
    setError("");
    setNotice("");
    try {
      await deleteSavingsGoal(goal.id);
      onActivityChanged();
      setNotice("Savings goal deleted.");
      await loadGoals();
    } catch (deleteError) {
      setError(deleteError.message || "Could not delete this savings goal.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="panel savings-goals-panel" id="goals">
      <div className="panel-heading">
        <div><h3>{t("Savings goals")}</h3><p>{t("Turn your plans into measurable progress")}</p></div>
        <button className="primary-button" type="button" onClick={openCreate}>{t("＋ Add goal")}</button>
      </div>
      {notice && <p className="transaction-notice" role="status">{t(notice)}</p>}
      {error && <div className="transaction-error" role="alert"><span>{t(error)}</span><button type="button" onClick={loadGoals}>Retry</button></div>}
      {formOpen && (
        <form className="transaction-form" onSubmit={submit}>
          <div className="transaction-form-heading"><h4>{t(editingId ? "Edit savings goal" : "Create a savings goal")}</h4><span>{t("Set a target and track what you have saved")}</span></div>
          <div className="transaction-form-grid">
            <label className="transaction-field-wide"><span>{t("Goal name *")}</span><input name="name" value={form.name} onChange={change} maxLength="120" placeholder={t("e.g. Emergency fund")} required /></label>
            <label><span>{t("Target amount (₹) *")}</span><input name="targetAmount" type="number" min="0.01" step="0.01" value={form.targetAmount} onChange={change} required /></label>
            <label><span>{t(editingId ? "Current saved total (₹)" : "Already saved (₹)")}</span><input name="currentAmount" type="number" min="0" step="0.01" value={form.currentAmount} onChange={change} disabled={Boolean(editingId)} required />{editingId && <small>{t("Add a contribution below to increase this total.")}</small>}</label>
            <label><span>{t("Target date")}</span><input name="targetDate" type="date" value={form.targetDate} onChange={change} /></label>
          </div>
          <div className="transaction-form-actions">
            <button className="secondary-button" type="button" disabled={saving} onClick={() => setFormOpen(false)}>{t("Cancel")}</button>
            <button className="primary-button" type="submit" disabled={saving}>{t(saving ? "Saving…" : editingId ? "Save changes" : "Create goal")}</button>
          </div>
        </form>
      )}
      {loading ? <p className="transaction-state" role="status">{t("Loading savings goals…")}</p> : goals.length === 0 ? (
        <div className="transaction-empty"><strong>{t("No savings goals yet")}</strong><p>{t("Create a goal to see your savings progress here.")}</p><button className="text-button" type="button" onClick={openCreate}>{t("Create your first goal")}</button></div>
      ) : (
        <div className="savings-goal-list">
          {goals.map((goal) => {
            const target = Number(goal.targetAmount) || 0;
            const saved = Number(goal.currentAmount) || 0;
            const percent = Math.min(Math.max(Number(goal.percentComplete) || 0, 0), 100);
            const remaining = Math.max(Number(goal.remainingAmount) || 0, 0);
            return (
              <article className="savings-goal-item" key={goal.id}>
                <div className="savings-goal-heading"><div><strong>{goal.name}</strong><span>{t("Target date: ")}{displayDate(goal.targetDate)}</span></div><div className="budget-item-actions"><button type="button" onClick={() => openEdit(goal)}>{t("Edit")}</button><button type="button" disabled={deletingId === goal.id} onClick={() => remove(goal)}>{t(deletingId === goal.id ? "Deleting…" : "Delete")}</button></div></div>
                <div className="budget-item-numbers"><strong>{currency.format(saved)} <span>{t("saved")}</span></strong><span>of {currency.format(target)}</span></div>
                <div className="budget-progress" role="progressbar" aria-label={goal.name + " savings progress"} aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent}><span style={{ width: percent + "%" }} /></div>
                <div className="budget-item-footer"><span>{percent}% {t("complete")}</span><strong>{remaining === 0 ? t("Goal reached") : currency.format(remaining) + " " + t("remaining")}</strong></div>
                <div className="savings-contribution-actions">
                  <button className="secondary-button" type="button" onClick={() => { setContributionGoalId(contributionGoalId === goal.id ? null : goal.id); setContributionError(""); setContributionForm({ amount: "", note: "" }); }}>{t("＋ Add contribution")}</button>
                  <button className="text-button" type="button" onClick={() => historyGoalId === goal.id ? setHistoryGoalId(null) : loadContributionHistory(goal.id)}> {t(historyGoalId === goal.id ? "Hide history" : "View history")}</button>
                </div>
                {contributionGoalId === goal.id && (
                  <form className="savings-contribution-form" onSubmit={(event) => submitContribution(event, goal.id)}>
                    <label><span>{t("Deposit amount (₹)")}</span><input type="number" name="amount" min="0.01" step="0.01" max={remaining.toFixed(2)} value={contributionForm.amount} onChange={(event) => setContributionForm((current) => ({ ...current, amount: event.target.value }))} required /></label>
                    <label><span>{t("Note (optional)")}</span><input type="text" name="note" maxLength="240" value={contributionForm.note} onChange={(event) => setContributionForm((current) => ({ ...current, note: event.target.value }))} placeholder={t("e.g. Monthly savings")} /></label>
                    <button className="primary-button" type="submit" disabled={contributionSaving || remaining <= 0}>{t(contributionSaving ? "Adding…" : "Save contribution")}</button>
                  </form>
                )}
                {contributionError && (contributionGoalId === goal.id || historyGoalId === goal.id) && <p className="transaction-error" role="alert">{t(contributionError)}</p>}
                {historyGoalId === goal.id && (
                  <div className="savings-contribution-history">
                    <strong>{t("Contribution history")}</strong>
                    {contributionLoading ? <p className="transaction-state">{t("Loading history…")}</p> : (contributionsByGoal[goal.id] || []).length ? (
                      (contributionsByGoal[goal.id] || []).map((item) => (
                        <div className="savings-contribution-row" key={item.id}>
                          <span>{item.note || t("Savings deposit")}<small>{new Date(item.contributedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</small></span>
                          <strong>+{currency.format(Number(item.amount) || 0)}</strong>
                        </div>
                      ))
                    ) : <p className="transaction-state">{t("No deposits recorded yet.")}</p>}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
