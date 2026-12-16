function csvText(value) {
  const text = String(value ?? "");
  const safeText = /^[\t\r\n ]*[=+@-]/.test(text) ? "'" + text : text;
  return '"' + safeText.replace(/"/g, '""') + '"';
}

function csvAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount.toFixed(2) : "0.00";
}

export function buildReportCsv({ categories = [], months = [], transactions = [] } = {}) {
  const rows = [[
    "Report section",
    "Period / category / date",
    "Income (INR)",
    "Expenses (INR)",
    "Amount (INR)",
    "Transaction type",
    "Title",
    "Category",
    "Category ID",
    "Payment method",
    "Description",
  ]];

  for (const month of months) {
    rows.push([
      "Monthly cash flow",
      month.monthStart || "",
      csvAmount(month.income),
      csvAmount(month.expenses),
      "",
      "",
      "",
      "",
      "",
      "",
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
      "",
      "",
      "",
      "",
      "",
      "",
    ]);
  }

  for (const transaction of transactions) {
    rows.push([
      "Transaction",
      transaction.transactionDate || "",
      "",
      "",
      csvAmount(transaction.amount),
      transaction.type || "",
      transaction.title || "",
      transaction.categoryName || "Uncategorised",
      transaction.categoryId || "",
      transaction.paymentMethod || "",
      transaction.description || "",
    ]);
  }

  return rows.map((row) => row.map(csvText).join(",")).join("\r\n") + "\r\n";
}
