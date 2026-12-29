import { useEffect, useRef, useState } from "react";
import { useLanguage } from "./LanguageContext.jsx";
import { toLocalDateInputValue } from "./lib/dateOnly.js";
import {
  createTransaction,
  getCategories,
  deleteTransaction,
  getTransactions,
  updateTransaction,
} from "./lib/api.js";
import { validateTransactionForm } from "./lib/transactionValidation.js";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function emptyForm() {
  return {
    type: "expense",
    amount: "",
    title: "",
    transactionDate: toLocalDateInputValue(),
    paymentMethod: "",
    description: "",
    categoryId: "",
  };
}

function formatDate(value) {
  return new Date(value + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function TransactionManager({ addFormRequest = 0, dataRevision = 0, onTransactionsChanged = () => {} }) {
  const { t } = useLanguage();
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const transactionFormRef = useRef(null);

  useEffect(() => {
    if (addFormRequest > 0) openCreateForm();
  }, [addFormRequest]);

  useEffect(() => {
    if (!formOpen || addFormRequest === 0) return;
    transactionFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [formOpen, addFormRequest]);

  useEffect(() => {
    const loadCategories = () => getCategories().then((result) => setCategories(result.categories || [])).catch(() => setCategories([]));
    loadCategories();
  }, [dataRevision, refreshVersion]);

  useEffect(() => {
    let cancelled = false;
    const filters = { limit: 50 };
    if (filter !== "all") filters.type = filter;
    if (search.trim()) filters.search = search.trim();

    setLoading(true);
    setLoadError("");
    getTransactions(filters)
      .then((result) => {
        if (!cancelled) setTransactions(result.transactions || []);
      })
      .catch((error) => {
        if (!cancelled) setLoadError(error.message || "Could not load transactions.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [filter, search, dataRevision, refreshVersion]);

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm());
    setFormErrors({});
    setFormError("");
    setFormOpen(true);
    setNotice("");
  }

  function openEditForm(transaction) {
    setEditingId(transaction.id);
    setForm({
      type: transaction.type,
      amount: String(transaction.amount),
      title: transaction.title,
      transactionDate: transaction.transactionDate,
      paymentMethod: transaction.paymentMethod || "",
      description: transaction.description || "",
      categoryId: transaction.categoryId || "",
    });
    setFormErrors({});
    setFormError("");
    setFormOpen(true);
    setNotice("");
  }

  function closeForm() {
    if (saving) return;
    setFormOpen(false);
    setEditingId(null);
    setFormErrors({});
    setFormError("");
  }

  function handleFieldChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value, ...(name === "type" ? { categoryId: "" } : {}) }));
    setFormErrors((current) => ({ ...current, [name]: "" }));
    setFormError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validation = validateTransactionForm(form);
    setFormErrors(validation.errors);
    setFormError("");
    if (!validation.isValid) return;

    setSaving(true);
    try {
      if (editingId) {
        await updateTransaction(editingId, form);
        setNotice("Transaction updated.");
      } else {
        await createTransaction(form);
        setNotice("Transaction added.");
      }
      setFormOpen(false);
      setEditingId(null);
      setForm(emptyForm());
      onTransactionsChanged();
    } catch (error) {
      setFormError(error.message || "Could not save this transaction.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(transaction) {
    const confirmed = window.confirm(t("Delete") + " " + transaction.title + "? " + t("This cannot be undone."));
    if (!confirmed) return;

    setDeletingId(transaction.id);
    setLoadError("");
    setNotice("");
    try {
      await deleteTransaction(transaction.id);
      setNotice("Transaction deleted.");
      onTransactionsChanged();
    } catch (error) {
      setLoadError(error.message || "Could not delete this transaction.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="panel transactions-panel live-transactions-panel" id="transactions">
      <div className="panel-heading">
        <div>
          <h3>{t("Transactions")}</h3>
          <p>{t("Your income and expense records")}</p>
        </div>
        <button className="primary-button transaction-add-button" type="button" onClick={openCreateForm}>
          {t("＋ Add transaction")}
        </button>
      </div>

      <div className="transaction-toolbar">
        <label className="transaction-search">
          <span className="visually-hidden">{t("Search transactions")}</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("Search title or description")}
          />
        </label>
        <label className="transaction-filter">
          <span className="visually-hidden">{t("Filter transactions by type")}</span>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">{t("All transactions")}</option>
            <option value="income">{t("Income")}</option>
            <option value="expense">{t("Expenses")}</option>
          </select>
        </label>
      </div>

      {notice && <p className="transaction-notice" role="status">{t(notice)}</p>}
      {loadError && (
        <div className="transaction-error" role="alert">
          <span>{t(loadError)}</span>
          <button type="button" onClick={() => setRefreshVersion((value) => value + 1)}>{t("Retry")}</button>
        </div>
      )}

      {formOpen && (
        <form ref={transactionFormRef} className="transaction-form" onSubmit={handleSubmit}>
          <div className="transaction-form-heading">
            <h4>{t(editingId ? "Edit transaction" : "Add a transaction")}</h4>
            <span>{t("Fields marked with * are required")}</span>
          </div>
          <div className="transaction-form-grid">
            <label>
              <span>{t("Type *")}</span>
              <select name="type" value={form.type} onChange={handleFieldChange} required>
                <option value="expense">{t("Expense")}</option>
                <option value="income">{t("Income")}</option>
              </select>
              {formErrors.type && <small>{t(formErrors.type)}</small>}
            </label>
            <label>
              <span>{t("Amount (₹) *")}</span>
              <input
                name="amount"
                type="number"
                min="0.01"
                max="9999999999.99"
                step="0.01"
                value={form.amount}
                onChange={handleFieldChange}
                placeholder="0.00"
                required
              />
              {formErrors.amount && <small>{t(formErrors.amount)}</small>}
            </label>
            <label className="transaction-field-wide">
              <span>{t("Title *")}</span>
              <input
                name="title"
                type="text"
                maxLength="160"
                value={form.title}
                onChange={handleFieldChange}
                placeholder={t("e.g. Monthly stipend")}
                required
              />
              {formErrors.title && <small>{t(formErrors.title)}</small>}
            </label>
            <label>
              <span>{t("Category")}</span>
              <select name="categoryId" value={form.categoryId} onChange={handleFieldChange}>
                <option value="">{t("Uncategorised")}</option>
                {categories.filter((category) => category.type === form.type).map((category) => (
                  <option value={category.id} key={category.id}>{category.name}</option>
                ))}
              </select>
            </label>
            <label>
              <span>{t("Date *")}</span>
              <input
                name="transactionDate"
                type="date"
                value={form.transactionDate}
                onChange={handleFieldChange}
                required
              />
              {formErrors.transactionDate && <small>{t(formErrors.transactionDate)}</small>}
            </label>
            
<label>
  <span>{t("Payment method")}</span>
  <select
    name="paymentMethod"
    value={form.paymentMethod}
    onChange={handleFieldChange}
  >
    <option value="">{t("Select payment method")}</option>
    {[
      "UPI",
      "Cash",
      "Debit Card",
      "Credit Card",
      "Net Banking",
      "Bank Transfer",
      "Other",
    ].map((method) => (
      <option value={method} key={method}>
        {t(method)}
      </option>
    ))}
  </select>
  {formErrors.paymentMethod && (
    <small>{t(formErrors.paymentMethod)}</small>
  )}
</label>

            <label className="transaction-field-wide">
              <span>{t("Description")}</span>
              <textarea
                name="description"
                rows="2"
                maxLength="2000"
                value={form.description}
                onChange={handleFieldChange}
                placeholder={t("Add an optional note")}
              />
              {formErrors.description && <small>{t(formErrors.description)}</small>}
            </label>
          </div>
          {formError && <p className="transaction-error" role="alert">{t(formError)}</p>}
          <div className="transaction-form-actions">
            <button className="secondary-button" type="button" onClick={closeForm} disabled={saving}>{t("Cancel")}</button>
            <button className="primary-button" type="submit" disabled={saving}>
              {t(saving ? "Saving…" : editingId ? "Save changes" : "Save transaction")}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="transaction-state" role="status">{t("Loading transactions…")}</p>
      ) : transactions.length === 0 ? (
        <div className="transaction-empty">
          <strong>{t(search || filter !== "all" ? "No matching transactions" : "No transactions yet")}</strong>
          <p>{search || filter !== "all"
            ? t("Try changing your search or filter.")
            : t("Add your first income or expense to start tracking your money.")}</p>
          {!search && filter === "all" && (
            <button className="text-button" type="button" onClick={openCreateForm}>{t("Add your first transaction")}</button>
          )}
        </div>
      ) : (
        <div className="live-transaction-list">
          {transactions.map((transaction) => {
            const isIncome = transaction.type === "income";
            return (
              <article className="live-transaction-row" key={transaction.id}>
                <div className={"transaction-mark " + (isIncome ? "green" : "orange")}>
                  {isIncome ? "↙" : "↗"}
                </div>
                <div className="transaction-description">
                  <strong>{transaction.title}</strong>
                  <span>
                    {t(isIncome ? "Income" : "Expense")}
                    {categories.find((category) => category.id === transaction.categoryId)?.name
                      ? " · " + categories.find((category) => category.id === transaction.categoryId).name : ""}
                    {transaction.categoryName ? " · " + transaction.categoryName : ""}
                    {transaction.paymentMethod ? " · " + transaction.paymentMethod : ""}
                    {" · " + formatDate(transaction.transactionDate)}
                  </span>
                  {transaction.description && <small>{transaction.description}</small>}
                </div>
                <strong className={isIncome ? "income" : "expense"}>
                  {isIncome ? "+" : "−"}{currency.format(Number(transaction.amount))}
                </strong>
                <div className="transaction-row-actions">
                  <button type="button" onClick={() => openEditForm(transaction)} aria-label={t("Edit") + " " + transaction.title}>{t("Edit")}</button>
                  <button
                    type="button"
                    onClick={() => handleDelete(transaction)}
                    disabled={deletingId === transaction.id}
                    aria-label={t("Delete") + " " + transaction.title}
                  >
                    {deletingId === transaction.id ? t("Deleting…") : t("Delete")}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default TransactionManager;

