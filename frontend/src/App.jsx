import ActivityHistory from "./ActivityHistory.jsx";
import { useEffect, useState } from "react";
import AuthScreen from "./AuthScreen.jsx";
import { useLanguage } from "./LanguageContext.jsx";
import TransactionManager from "./TransactionManager.jsx";
import BudgetManager from "./BudgetManager.jsx";
import SavingsGoals from "./SavingsGoals.jsx";
import CategoryManager from "./CategoryManager.jsx";
import { formatWeekLabel, getWeeklyBarHeight, summarizeWeeklySpending } from "./lib/weeklySpending.js";
import { buildReportCsv } from "./lib/reportCsv.js";
import { fetchAllTransactions } from "./lib/fetchAllTransactions.js";
import { applyTheme, getInitialTheme } from "./lib/themePreference.js";
import {
  clearAccessToken,
  getCurrentUser,
  getStoredAccessToken,
  storeAccessToken,
  getOverview,
  getWeeklySpending,
  getCategorySpending,
  getTransactions,
  getCategories,
} from "./lib/api.js";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatChange(value) {
  if (value === null || value === undefined) return "No previous-month data";
  return (value > 0 ? "+" : "") + value.toFixed(1) + "% vs. last month";
}

function App() {
  const { language, setLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState(() => window.location.hash.slice(1) || "overview");
  const [authStatus, setAuthStatus] = useState("checking");
  const [theme, setTheme] = useState(getInitialTheme);
  const [user, setUser] = useState(null);
  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState("");
  const [transactionFormRequest, setTransactionFormRequest] = useState(0);
  const [weeklySpending, setWeeklySpending] = useState([]);
  const [weeklySpendingError, setWeeklySpendingError] = useState("");
  const [dataRevision, setDataRevision] = useState(0);
  const [activityRevision, setActivityRevision] = useState(0);
  const [analytics, setAnalytics] = useState({ categories: [], months: [] });
  const [analyticsError, setAnalyticsError] = useState("");
  const [exportingReports, setExportingReports] = useState(false);
  const [exportError, setExportError] = useState("");

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    document.body.classList.add("navigation-open");
    const handleEscape = (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.classList.remove("navigation-open");
      window.removeEventListener("keydown", handleEscape);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const updateActiveSection = () => setActiveSection(window.location.hash.slice(1) || "overview");
    window.addEventListener("hashchange", updateActiveSection);
    return () => window.removeEventListener("hashchange", updateActiveSection);
  }, []);

  useEffect(() => {
    if (!getStoredAccessToken()) {
      setAuthStatus("signed-out");
      return;
    }

    getCurrentUser()
      .then((result) => {
        setUser(result.user);
        setAuthStatus("signed-in");
      })
      .catch(() => {
        clearAccessToken();
        setAuthStatus("signed-out");
      });
  }, []);

  useEffect(() => {
    if (authStatus !== "signed-in") return undefined;
    let cancelled = false;
    setOverviewLoading(true);
    setOverviewError("");
    getOverview()
      .then((result) => {
        if (!cancelled) setOverview(result.overview);
      })
      .catch((error) => {
        if (!cancelled) setOverviewError(error.message || "Could not load your financial summary.");
      })
      .finally(() => {
        if (!cancelled) setOverviewLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authStatus, dataRevision]);

  useEffect(() => {
    if (authStatus !== "signed-in") return undefined;
    let cancelled = false;
    setWeeklySpendingError("");
    getWeeklySpending()
      .then((result) => {
        if (!cancelled) setWeeklySpending(result.weeks || []);
      })
      .catch((error) => {
        if (!cancelled) setWeeklySpendingError(error.message || "Could not load weekly spending.");
      });
    return () => {
      cancelled = true;
    };
  }, [authStatus, dataRevision]);


  useEffect(() => {
    if (authStatus !== "signed-in") return undefined;
    let cancelled = false;
    setAnalyticsError("");
    getCategorySpending()
      .then((result) => {
        if (!cancelled) setAnalytics({ categories: result.categories || [], months: result.months || [] });
      })
      .catch((error) => {
        if (!cancelled) setAnalyticsError(error.message || "Could not load reports.");
      });
    return () => { cancelled = true; };
  }, [authStatus, dataRevision]);

  function handleDataChanged() {
    setDataRevision((value) => value + 1);
  }

  function toggleTheme() {
    setTheme((current) => current === "dark" ? "light" : "dark");
  }

  function handleAuthenticated(result) {
    storeAccessToken(result.accessToken);
    setUser(result.user);
    setAuthStatus("signed-in");
  }

  async function handleExportReports() {
    setExportingReports(true);
    setExportError("");
    try {
      const [transactions, categoryResult] = await Promise.all([
        fetchAllTransactions((filters) => getTransactions(filters)),
        getCategories().catch(() => ({ categories: [] })),
      ]);
      const categoryNames = new Map(
        (categoryResult.categories || []).map((category) => [category.id, category.name]),
      );
      const transactionsWithCategoryNames = transactions.map((transaction) => ({
        ...transaction,
        categoryName: categoryNames.get(transaction.categoryId) || "Uncategorised",
      }));
      const csv = buildReportCsv({ ...analytics, transactions: transactionsWithCategoryNames });
      const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "expenseiq-full-report.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setExportError(error.message || "Could not export your financial report.");
    } finally {
      setExportingReports(false);
    }
  }

  function handleLogout() {
    clearAccessToken();
    setUser(null);
    setOverview(null);
    setAnalytics({ categories: [], months: [] });
    setAnalyticsError("");
    setOverviewError("");
    setAuthStatus("signed-out");
  }

  if (authStatus === "checking") {
    return <div className="auth-loading" role="status">{t("Loading…")}</div>;
  }

  if (authStatus === "signed-out") {
    return <AuthScreen onAuthenticated={handleAuthenticated} theme={theme} onToggleTheme={toggleTheme} />;
  }

  const firstName = user?.fullName?.split(" ")[0] || "there";
  const summaryCards = [
    {
      label: t("Total balance"),
      amount: overview ? currency.format(Number(overview.totalBalance)) : "—",
      change: t("Net income minus expenses"),
      tone: "neutral",
      icon: "↗",
    },
    {
      label: t("Monthly income"),
      amount: overview ? currency.format(Number(overview.monthIncome)) : "—",
      change: formatChange(overview?.incomeChange),
      tone: overview?.incomeChange < 0 ? "negative" : "positive",
      icon: "↓",
    },
    {
      label: t("Monthly expenses"),
      amount: overview ? currency.format(Number(overview.monthExpenses)) : "—",
      change: formatChange(overview?.expenseChange),
      tone: overview?.expenseChange > 0 ? "negative" : "positive",
      icon: "↗",
    },
  ];
  const { maximum: weeklyMaximum, total: weeklyTotal } = summarizeWeeklySpending(weeklySpending);
  const initials = (user?.fullName || "User")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="app-shell">
      <aside className={"sidebar" + (mobileMenuOpen ? " mobile-open" : "")}>
        <a className="brand" href="/" aria-label="ExpenseIQ home">
          <span className="brand-mark">E</span>
          <span>Expense<span className="brand-light">IQ</span></span>
        </a>
        <p className="nav-caption">{t("WORKSPACE")}</p>
        <nav id="main-navigation" className="navigation" aria-label="Main navigation">
          {[['overview', '▦', 'Overview'], ['transactions', '↔', 'Transactions'], ['categories', '◉', 'Categories'], ['budgets', '◷', 'Budgets'], ['reports', '▥', 'Reports'], ['goals', '◎', 'Savings goals'], ['activity', '◴', 'Activity History']].map(([id, icon, label]) => (
            <a key={id} className={"nav-link" + (activeSection === id ? " active" : "")} aria-current={activeSection === id ? "location" : undefined} href={"#" + id} onClick={() => { setActiveSection(id); setMobileMenuOpen(false); }}><span>{icon}</span> {t(label)}</a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon">✦</span>
            <strong>{t("Make every rupee count.")}</strong>
            <p>{t("Small steps today build stronger financial habits tomorrow.")}</p>
          </div>
          <div className="profile">
            <div className="avatar">{initials || "U"}</div>
            <div className="profile-details">
              <strong>{user?.fullName || t("Your account")}</strong>
              <small>{user?.email || t("Personal workspace")}</small>
            </div>
            <button className="profile-logout" type="button" onClick={handleLogout}>{t("Log out")}</button>
          </div>
        </div>
      </aside>

      {mobileMenuOpen && <button className="mobile-menu-backdrop" type="button" aria-label={t("Close navigation menu")} onClick={() => setMobileMenuOpen(false)} />}
      <main className="main-content" id="overview">
        <header className="topbar">
          <button className="mobile-menu-toggle" type="button" aria-label={mobileMenuOpen ? t("Close navigation menu") : t("Open navigation menu")} aria-expanded={mobileMenuOpen} aria-controls="main-navigation" onClick={() => setMobileMenuOpen((open) => !open)}>{mobileMenuOpen ? "✕" : "☰"}</button>
          <div><span className="eyebrow">{t("PERSONAL FINANCE")}</span><h1>{t("Overview")}</h1></div>
          <div className="topbar-actions">
            <label className="language-picker"><span className="visually-hidden">{t("Language")}</span><select value={language} onChange={(event) => setLanguage(event.target.value)} aria-label={t("Language")}><option value="en">English</option><option value="hi">हिन्दी</option></select></label><span className="date-label">{t("Your financial snapshot")}</span>
            <button className="primary-button" type="button" onClick={() => setTransactionFormRequest((value) => value + 1)}>{t("＋ Add transaction")}</button>
            <button className="theme-toggle" type="button" aria-label={t(theme === "dark" ? "Switch to light mode" : "Switch to dark mode")} aria-pressed={theme === "dark"} onClick={toggleTheme}>{theme === "dark" ? "☀" : "☾"}</button>
            <button className="logout-button" type="button" onClick={handleLogout}>{t("Log out")}</button>
          </div>
        </header>

        <section className="welcome-row">
          <div><h2>{t("Good to see you,")} {firstName} 👋</h2><p>{t("Here’s what’s happening with your money.")}</p></div>
        </section>

        <section className="summary-grid" aria-label={t("Your financial summary")} aria-busy={overviewLoading}>
          {summaryCards.map((card) => (
            <article className="summary-card" key={card.label}>
              <div className="card-top"><span>{card.label}</span><span className="card-icon">{card.icon}</span></div>
              <strong className="amount">{overviewLoading ? "Loading…" : card.amount}</strong>
              <span className={"change " + card.tone}>{overviewError ? t("Summary unavailable") : t(card.change)}</span>
            </article>
          ))}
        </section>

        <section className="content-grid">
          <article className="panel spending-panel" id="reports">
            <div className="panel-heading"><div><h3>{t("Spending overview")}</h3><p>{t("Your spending activity at a glance")}</p></div><button className="select-button" type="button">{t("This month⌄")}</button></div>
            <div className="chart-placeholder">
              <div className="chart-total"><span>{t("Last 4 weeks")}</span><strong>{currency.format(weeklyTotal)}</strong><small>{t(weeklySpendingError || "Expense transactions · INR")}</small></div>
              {weeklySpending.length > 0 ? (
                <>
                  <div className="bars" aria-label={t("Weekly spending based on saved expense transactions")}>
                    {weeklySpending.map((week) => {
                      const amount = Number(week.totalSpent) || 0;
                      const height = getWeeklyBarHeight(amount, weeklyMaximum);
                      return <span className="bar" title={currency.format(amount)} style={{ height: height + "%" }} key={week.weekStart} />;
                    })}
                  </div>
                  <div className="chart-labels">
                    {weeklySpending.map((week) => <span key={week.weekStart}>{formatWeekLabel(week.weekStart)}</span>)}
                  </div>
                </>
              ) : (
                <p className="transaction-state" role="status">{t(weeklySpendingError || "No weekly spending data is available yet.")}</p>
              )}
            </div>
          </article>

          <BudgetManager dataRevision={dataRevision} onActivityChanged={() => setActivityRevision((n) => n + 1)} />
        </section>

        <CategoryManager dataRevision={dataRevision} onDataChanged={handleDataChanged} />


        <section className="panel analytics-panel">
          <div className="panel-heading"><div><h3>{t("Reports & analytics")}</h3><p>{t("Monthly cash flow and expense categories from your saved transactions")}</p></div><button className="secondary-button" type="button" onClick={handleExportReports} disabled={exportingReports}>{exportingReports ? "Preparing report…" : "Download full CSV"}</button></div>
          {analyticsError && <p className="transaction-error" role="alert">{t(analyticsError)}</p>}
          {exportError && <p className="transaction-error" role="alert">{t(exportError)}</p>}
          <div className="analytics-months">
            {analytics.months.map((month) => {
              const label = new Date(month.monthStart + "T00:00:00").toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
              const income = Number(month.income) || 0;
              const expenses = Number(month.expenses) || 0;
              const maximum = Math.max(income, expenses, 1);
              return (
                <div className="analytics-month" key={month.monthStart}>
                  <div className="analytics-month-bars" aria-label={label + " income and expenses"}>
                    <span className="income-bar" title={"Income " + currency.format(income)} style={{ height: (income / maximum * 100) + "%" }} />
                    <span className="expense-bar" title={"Expenses " + currency.format(expenses)} style={{ height: (expenses / maximum * 100) + "%" }} />
                  </div>
                  <strong>{label}</strong>
                  <small>{t("In")} {currency.format(income)}</small>
                  <small>{t("Out")} {currency.format(expenses)}</small>
                </div>
              );
            })}
          </div>
          <div className="analytics-legend"><span><i className="income-dot" /> {t("Income")}</span><span><i className="expense-dot" /> {t("Expenses")}</span></div>
          <div className="category-report">
            <h4>{t("This month's expense breakdown")}</h4>
            {analytics.categories.length ? analytics.categories.map((item) => (
              <div className="category-report-row" key={item.categoryName}>
                <span><i style={{ background: item.color }} />{item.categoryName}</span>
                <strong>{currency.format(Number(item.amount) || 0)}</strong>
              </div>
            )) : <p className="transaction-state">{t("No expense categories recorded this month yet.")}</p>}
          </div>
        </section>
        <SavingsGoals onActivityChanged={() => setActivityRevision((n) => n + 1)} />
        <TransactionManager addFormRequest={transactionFormRequest} dataRevision={dataRevision} onTransactionsChanged={handleDataChanged} />
        <ActivityHistory active={activeSection === "activity"} revision={dataRevision + activityRevision} />
        <p className="demo-note">{overviewError ? t(overviewError) + " " + t("Use the transactions section to review your saved records.") : t("Balance, monthly totals and weekly spending are calculated from your saved transactions.")}</p>
      </main>
    </div>
  );
}

export default App;

