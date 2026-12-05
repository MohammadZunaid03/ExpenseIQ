import { useEffect, useState } from "react";
import AuthScreen from "./AuthScreen.jsx";
import TransactionManager from "./TransactionManager.jsx";
import BudgetManager from "./BudgetManager.jsx";
import {
  clearAccessToken,
  getCurrentUser,
  getStoredAccessToken,
  storeAccessToken,
  getOverview,
  getWeeklySpending,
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
  const [authStatus, setAuthStatus] = useState("checking");
  const [user, setUser] = useState(null);
  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState("");
  const [transactionFormRequest, setTransactionFormRequest] = useState(0);
  const [weeklySpending, setWeeklySpending] = useState([]);
  const [weeklySpendingError, setWeeklySpendingError] = useState("");
  const [transactionRefreshVersion, setTransactionRefreshVersion] = useState(0);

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
  }, [authStatus, transactionRefreshVersion]);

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
  }, [authStatus, transactionRefreshVersion]);

  function handleAuthenticated(result) {
    storeAccessToken(result.accessToken);
    setUser(result.user);
    setAuthStatus("signed-in");
  }

  function handleLogout() {
    clearAccessToken();
    setUser(null);
    setOverview(null);
    setOverviewError("");
    setAuthStatus("signed-out");
  }

  if (authStatus === "checking") {
    return <div className="auth-loading" role="status">Loading your ExpenseIQ workspace…</div>;
  }

  if (authStatus === "signed-out") {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  const firstName = user?.fullName?.split(" ")[0] || "there";
  const summaryCards = [
    {
      label: "Total balance",
      amount: overview ? currency.format(Number(overview.totalBalance)) : "—",
      change: "Net income minus expenses",
      tone: "neutral",
      icon: "↗",
    },
    {
      label: "Monthly income",
      amount: overview ? currency.format(Number(overview.monthIncome)) : "—",
      change: formatChange(overview?.incomeChange),
      tone: overview?.incomeChange < 0 ? "negative" : "positive",
      icon: "↓",
    },
    {
      label: "Monthly expenses",
      amount: overview ? currency.format(Number(overview.monthExpenses)) : "—",
      change: formatChange(overview?.expenseChange),
      tone: overview?.expenseChange > 0 ? "negative" : "positive",
      icon: "↗",
    },
  ];
  const weeklyMaximum = Math.max(1, ...weeklySpending.map((week) => Number(week.totalSpent) || 0));
  const weeklyTotal = weeklySpending.reduce((sum, week) => sum + (Number(week.totalSpent) || 0), 0);
  const initials = (user?.fullName || "User")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="ExpenseIQ home">
          <span className="brand-mark">E</span>
          <span>Expense<span className="brand-light">IQ</span></span>
        </a>
        <p className="nav-caption">WORKSPACE</p>
        <nav className="navigation" aria-label="Main navigation">
          <a className="nav-link active" href="#overview"><span>▦</span> Overview</a>
          <a className="nav-link" href="#transactions"><span>↔</span> Transactions</a>
          <a className="nav-link" href="#budgets"><span>◷</span> Budgets</a>
          <a className="nav-link" href="#reports"><span>▥</span> Reports</a>
          <a className="nav-link" href="#goals"><span>◎</span> Savings goals</a>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon">✦</span>
            <strong>Make every rupee count.</strong>
            <p>Small steps today build stronger financial habits tomorrow.</p>
          </div>
          <div className="profile">
            <div className="avatar">{initials || "U"}</div>
            <div className="profile-details">
              <strong>{user?.fullName || "Your account"}</strong>
              <small>{user?.email || "Personal workspace"}</small>
            </div>
            <button className="profile-logout" type="button" onClick={handleLogout}>Log out</button>
          </div>
        </div>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar">
          <div><span className="eyebrow">PERSONAL FINANCE</span><h1>Overview</h1></div>
          <div className="topbar-actions">
            <span className="date-label">Your financial snapshot</span>
            <button className="primary-button" type="button" onClick={() => setTransactionFormRequest((value) => value + 1)}>＋ Add transaction</button>
            <button className="logout-button" type="button" onClick={handleLogout}>Log out</button>
          </div>
        </header>

        <section className="welcome-row">
          <div><h2>Good to see you, {firstName} 👋</h2><p>Here’s what’s happening with your money.</p></div>
        </section>

        <section className="summary-grid" aria-label="Your financial summary" aria-busy={overviewLoading}>
          {summaryCards.map((card) => (
            <article className="summary-card" key={card.label}>
              <div className="card-top"><span>{card.label}</span><span className="card-icon">{card.icon}</span></div>
              <strong className="amount">{overviewLoading ? "Loading…" : card.amount}</strong>
              <span className={"change " + card.tone}>{overviewError ? "Summary unavailable" : card.change}</span>
            </article>
          ))}
        </section>

        <section className="content-grid">
          <article className="panel spending-panel" id="reports">
            <div className="panel-heading"><div><h3>Spending overview</h3><p>Your spending activity at a glance</p></div><button className="select-button" type="button">This month⌄</button></div>
            <div className="chart-placeholder">
              <div className="chart-total"><span>Last 4 weeks</span><strong>{currency.format(weeklyTotal)}</strong><small>{weeklySpendingError || "Expense transactions · INR"}</small></div>
              {weeklySpending.length > 0 ? (
                <>
                  <div className="bars" aria-label="Weekly spending based on saved expense transactions">
                    {weeklySpending.map((week) => {
                      const amount = Number(week.totalSpent) || 0;
                      const height = amount === 0 ? 2 : Math.max(6, (amount / weeklyMaximum) * 100);
                      return <span className="bar" title={currency.format(amount)} style={{ height: height + "%" }} key={week.weekStart} />;
                    })}
                  </div>
                  <div className="chart-labels">
                    {weeklySpending.map((week) => <span key={week.weekStart}>{new Date(week.weekStart + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>)}
                  </div>
                </>
              ) : (
                <p className="transaction-state" role="status">{weeklySpendingError || "No weekly spending data is available yet."}</p>
              )}
            </div>
          </article>

          <BudgetManager />
        </section>

        <TransactionManager addFormRequest={transactionFormRequest} onTransactionsChanged={() => setTransactionRefreshVersion((value) => value + 1)} />
        <p className="demo-note">{overviewError ? overviewError + " Use the transactions section to review your saved records." : "Balance, monthly totals and weekly spending are calculated from your saved transactions."}</p>
      </main>
    </div>
  );
}

export default App;
