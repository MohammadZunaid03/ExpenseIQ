import test from "node:test";
import assert from "node:assert/strict";
import { buildReportCsv } from "../src/lib/reportCsv.js";

test("builds monthly cash-flow, category and transaction rows with two-decimal amounts", () => {
  const csv = buildReportCsv({
    months: [{ monthStart: "2026-12-01", income: "12500", expenses: "4200.5" }],
    categories: [{ categoryName: "Food", amount: "850.25" }],
    transactions: [{
      transactionDate: "2026-12-10",
      amount: "250.5",
      type: "expense",
      title: "Lunch",
      categoryName: "Dining",
      categoryId: "cat-1",
      paymentMethod: "UPI",
      description: "Team lunch",
    }],
  });

  assert.equal(csv, [
    '"Report section","Period / category / date","Income (INR)","Expenses (INR)","Amount (INR)","Transaction type","Title","Category","Category ID","Payment method","Description"',
    '"Monthly cash flow","2026-12-01","12500.00","4200.50","","","","","","","",""',
    '"Expense category","Food","","","850.25","","","","","","",""',
    '"Transaction","2026-12-10","","","250.50","expense","Lunch","Dining","cat-1","UPI","Team lunch"',
    "",
  ].join("\r\n"));
});

test("quotes commas, quotes and line breaks in exported text fields", () => {
  const csv = buildReportCsv({
    transactions: [{
      transactionDate: "2026-12-10",
      title: 'Food, "eating out"\nweekly',
      description: "Paid, then reimbursed",
      amount: 10,
    }],
  });

  assert.ok(csv.includes('"Food, ""eating out""\nweekly"'));
  assert.ok(csv.includes('"Paid, then reimbursed"'));
});

test("prefixes spreadsheet formula-like category and transaction text", () => {
  const csv = buildReportCsv({
    categories: [{ categoryName: '=HYPERLINK("https://example.com")', amount: 1 }],
    transactions: [
      { title: "  +SUM(A1:A2)", categoryName: "=formula", amount: 2 },
      { title: "@account", amount: 3 },
      { description: "-cmd", amount: 4 },
    ],
  });

  assert.ok(csv.includes('"\'=HYPERLINK(""https://example.com"")"'));
  assert.ok(csv.includes('"\'  +SUM(A1:A2)"'));
  assert.ok(csv.includes('"\'=formula"'));
  assert.ok(csv.includes('"\'@account"'));
  assert.ok(csv.includes('"\'-cmd"'));
});

test("returns a valid header-only CSV when no report data exists", () => {
  const csv = buildReportCsv();
  assert.equal(csv.split("\r\n").length, 2);
  assert.ok(csv.startsWith('"Report section"'));
});

test("replaces invalid numeric values with zero instead of exporting NaN", () => {
  const csv = buildReportCsv({
    months: [{ monthStart: "2026-12-01", income: "not-a-number", expenses: null }],
  });

  assert.ok(csv.includes('"0.00","0.00"'));
});
