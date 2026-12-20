import { useEffect, useState } from "react";
import { useLanguage } from "./LanguageContext.jsx";
import { createCategory, deleteCategory, getCategories, updateCategory } from "./lib/api.js";
import { validateCategoryForm } from "./lib/categoryValidation.js";

const EMPTY_FORM = { name: "", type: "expense", color: "#64748b" };

function CategoryManager() {
  const { t } = useLanguage();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadCategories() {
    setLoading(true);
    setError("");
    try {
      const result = await getCategories();
      setCategories(result.categories || []);
    } catch (loadError) {
      setError(loadError.message || "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadCategories(); }, []);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
    setError("");
    setNotice("");
  }

  function openEdit(category) {
    if (category.isDefault) return;
    setEditingId(category.id);
    setForm({ name: category.name, type: category.type, color: category.color || "#64748b" });
    setFormOpen(true);
    setError("");
    setNotice("");
  }

  function cancelForm() {
    if (saving) return;
    setFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    const validation = validateCategoryForm(form);
    if (!validation.isValid) {
      setError(Object.values(validation.errors)[0]);
      return;
    }
    const { name } = validation.value;
    setSaving(true);
    setError("");
    try {
      if (editingId) {
        await updateCategory(editingId, { name, type: form.type, color: form.color });
        setNotice("Category updated.");
      } else {
        await createCategory({ name, type: form.type, color: form.color });
        setNotice("Category created.");
      }
      setFormOpen(false);
      setEditingId(null);
      window.dispatchEvent(new Event("expenseiq:categories-changed"));
      await loadCategories();
    } catch (saveError) {
      setError(saveError.message || "Could not save this category.");
    } finally {
      setSaving(false);
    }
  }

  async function removeCategory(category) {
    if (category.isDefault || !window.confirm(t("Delete") + " " + category.name + "? " + t("Existing transactions will remain uncategorised."))) return;
    setDeletingId(category.id);
    setError("");
    setNotice("");
    try {
      await deleteCategory(category.id);
      setNotice("Category deleted. Existing transactions are retained without a category.");
      window.dispatchEvent(new Event("expenseiq:categories-changed"));
      await loadCategories();
    } catch (deleteError) {
      setError(deleteError.message || "Could not delete this category.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="panel category-manager-panel" id="categories" aria-labelledby="categories-heading">
      <div className="panel-heading">
        <div><h3 id="categories-heading">{t("Categories")}</h3><p>{t("Organise income and expense transactions")}</p></div>
        <button className="primary-button" type="button" onClick={openCreate}>{t("＋ Add category")}</button>
      </div>
      {notice && <p className="transaction-notice" role="status">{t(notice)}</p>}
      {error && <p className="transaction-error" role="alert">{t(error)}</p>}
      {formOpen && (
        <form className="transaction-form category-form" onSubmit={submit}>
          <div className="transaction-form-heading"><h4>{t(editingId ? "Edit category" : "Create a category")}</h4><span>{t("Category names can contain up to 80 characters")}</span></div>
          <div className="transaction-form-grid">
            <label className="transaction-field-wide"><span>{t("Category name")}</span><input autoFocus maxLength={80} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
            <label><span>{t("Type")}</span><select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option value="expense">{t("Expense")}</option><option value="income">{t("Income")}</option></select></label>
            <label className="category-color-field"><span>{t("Color")}</span><input aria-label={t("Category color")} type="color" value={form.color} onChange={(event) => setForm({ ...form, color: event.target.value })} /></label>
          </div>
          <div className="transaction-form-actions"><button className="secondary-button" type="button" onClick={cancelForm} disabled={saving}>{t("Cancel")}</button><button className="primary-button" type="submit" disabled={saving}>{t(saving ? "Saving…" : editingId ? "Save changes" : "Create category")}</button></div>
        </form>
      )}
      {loading ? <p className="transaction-state" role="status">{t("Loading categories…")}</p> : categories.length === 0 ? (
        <div className="transaction-empty"><strong>{t("No categories yet")}</strong><p>{t("Create a category to organise your transactions.")}</p></div>
      ) : (
        <div className="category-list">
          {categories.map((category) => (
            <article className="category-item" key={category.id}>
              <span className="category-swatch" style={{ backgroundColor: category.color || "#64748b" }} aria-hidden="true" />
              <div className="category-details"><strong>{category.name}</strong><span>{t(category.type === "income" ? "Income" : "Expense")} · {category.isDefault ? t("System category") : t("Your category")}</span></div>
              {category.isDefault ? <span className="category-protected">{t("Built in")}</span> : <div className="budget-item-actions"><button type="button" onClick={() => openEdit(category)}>{t("Edit")}</button><button type="button" disabled={deletingId === category.id} onClick={() => removeCategory(category)}>{t(deletingId === category.id ? "Deleting…" : "Delete")}</button></div>}
            </article>
          ))}
        </div>
      )}
      <p className="category-help">{t("Deleting a category keeps its transactions and budgets; they become uncategorised or general.")}</p>
    </section>
  );
}

export default CategoryManager;
