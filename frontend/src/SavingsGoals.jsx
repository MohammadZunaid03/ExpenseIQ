import { useEffect, useState } from "react";
import { createSavingsGoal, deleteSavingsGoal, getSavingsGoals, updateSavingsGoal } from "./lib/api.js";

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const blankForm = () => ({ name: "", targetAmount: "", currentAmount: "0", targetDate: "" });

function displayDate(value) {
  if (!value) return "No target date";
  return new Date(String(value).slice(0, 10) + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function SavingsGoals() {
  const [goals, setGoals] = useState([]);
  const [form, setForm] = useState(blankForm);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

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
    if (!form.name.trim()) return setError("Enter a name for this savings goal.");
    if (!Number.isFinite(Number(form.targetAmount)) || Number(form.targetAmount) <= 0) return setError("Enter a target amount greater than zero.");
    if (!Number.isFinite(Number(form.currentAmount)) || Number(form.currentAmount) < 0) return setError("Enter a valid current savings amount.");
    if (Number(form.currentAmount) > Number(form.targetAmount)) return setError("Current savings cannot exceed the target.");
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
      setFormOpen(false);
      setEditingId(null);
      await loadGoals();
    } catch (saveError) {
      setError(saveError.message || "Could not save this savings goal.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(goal) {
    if (!window.confirm("Delete the savings goal '" + goal.name + "'?")) return;
    setDeletingId(goal.id);
    setError("");
    setNotice("");
    try {
      await deleteSavingsGoal(goal.id);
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
        <div><h3>Savings goals</h3><p>Turn your plans into measurable progress</p></div>
        <button className="primary-button" type="button" onClick={openCreate}>＋ Add goal</button>
      </div>
      {notice && <p className="transaction-notice" role="status">{notice}</p>}
      {error && <div className="transaction-error" role="alert"><span>{error}</span><button type="button" onClick={loadGoals}>Retry</button></div>}
      {formOpen && (
        <form className="transaction-form" onSubmit={submit}>
          <div className="transaction-form-heading"><h4>{editingId ? "Edit savings goal" : "Create a savings goal"}</h4><span>Set a target and track what you have saved</span></div>
          <div className="transaction-form-grid">
            <label className="transaction-field-wide"><span>Goal name *</span><input name="name" value={form.name} onChange={change} maxLength="120" placeholder="e.g. Emergency fund" required /></label>
            <label><span>Target amount (₹) *</span><input name="targetAmount" type="number" min="0.01" step="0.01" value={form.targetAmount} onChange={change} required /></label>
            <label><span>Already saved (₹)</span><input name="currentAmount" type="number" min="0" step="0.01" value={form.currentAmount} onChange={change} required /></label>
            <label><span>Target date</span><input name="targetDate" type="date" value={form.targetDate} onChange={change} /></label>
          </div>
          <div className="transaction-form-actions">
            <button className="secondary-button" type="button" disabled={saving} onClick={() => setFormOpen(false)}>Cancel</button>
            <button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Create goal"}</button>
          </div>
        </form>
      )}
      {loading ? <p className="transaction-state" role="status">Loading savings goals…</p> : goals.length === 0 ? (
        <div className="transaction-empty"><strong>No savings goals yet</strong><p>Create a goal to see your savings progress here.</p><button className="text-button" type="button" onClick={openCreate}>Create your first goal</button></div>
      ) : (
        <div className="savings-goal-list">
          {goals.map((goal) => {
            const target = Number(goal.targetAmount) || 0;
            const saved = Number(goal.currentAmount) || 0;
            const percent = Math.min(Math.max(Number(goal.percentComplete) || 0, 0), 100);
            const remaining = Math.max(Number(goal.remainingAmount) || 0, 0);
            return (
              <article className="savings-goal-item" key={goal.id}>
                <div className="savings-goal-heading"><div><strong>{goal.name}</strong><span>Target date: {displayDate(goal.targetDate)}</span></div><div className="budget-item-actions"><button type="button" onClick={() => openEdit(goal)}>Edit</button><button type="button" disabled={deletingId === goal.id} onClick={() => remove(goal)}>{deletingId === goal.id ? "Deleting…" : "Delete"}</button></div></div>
                <div className="budget-item-numbers"><strong>{currency.format(saved)} <span>saved</span></strong><span>of {currency.format(target)}</span></div>
                <div className="budget-progress" role="progressbar" aria-label={goal.name + " savings progress"} aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent}><span style={{ width: percent + "%" }} /></div>
                <div className="budget-item-footer"><span>{percent}% complete</span><strong>{remaining === 0 ? "Goal reached" : currency.format(remaining) + " remaining"}</strong></div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
