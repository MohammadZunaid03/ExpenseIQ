function csvText(value) {
  const text = String(value ?? "");
  const safeText = /^[\\t\\r\\n ]*[=+@-]/.test(text) ? "'" + text : text;
  return '"' + safeText.replace(/"/g, '""') + '"';
}

function csvAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount.toFixed(2) : "0.00";
}

export function buildReportCsv({ categories = [], months = [] } = {}) {
  const rows = [[
    "Report section",
    "Period / category",
    "Income (INR)",
    "Expenses (INR)",
    "Amount (INR)",
  ]];

  for (const month of months) {
    rows.push([
      "Monthly cash flow",
      month.monthStart || "",
      csvAmount(month.income),
      csvAmount(month.expenses),
      "",
    ]);
  }

  for (const category of categories) {
    rows.push([
      "Expense category",
      category.categoryName || "Uncategorised",
      "",
      "",
      csvAmount(category.amount),
    ]);
  }

  return rows.map((row) => row.map(csvText).join(",")).join("\r\n") + "\r\n";
}
