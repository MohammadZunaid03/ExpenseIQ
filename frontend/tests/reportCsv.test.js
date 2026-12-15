import test from "node:test";
import assert from "node:assert/strict";
import { buildReportCsv } from "../src/lib/reportCsv.js";

test("builds monthly cash-flow and category rows with two-decimal amounts", () => {
  const csv = buildReportCsv({
    months: [{ monthStart: "2026-12-01", income: "12500", expenses: "4200.5" }],
    categories: [{ categoryName: "Food", amount: "850.25" }],
  });

  assert.equal(csv, [
    '"Report section","Period / category","Income (INR)","Expenses (INR)","Amount (INR)"',
    '"Monthly cash flow","2026-12-01","12500.00","4200.50",""',
    '"Expense category","Food","","","850.25"',
    "",
  ].join("\r\n"));
});

test("quotes commas, quotes and line breaks in category names", () => {
  const csv = buildReportCsv({
    categories: [{ categoryName: 'Food, "eating out"\nweekly', amount: 10 }],
  });

  assert.ok(csv.includes('"Food, ""eating out""\nweekly"'));
});

test("prefixes spreadsheet formula-like category names", () => {
  const csv = buildReportCsv({
    categories: [
      { categoryName: "=HYPERLINK(\\"https://example.com\\")", amount: 1 },
      { categoryName: "  +SUM(A1:A2)", amount: 2 },
      { categoryName: "@account", amount: 3 },
      { categoryName: "-cmd", amount: 4 },
    ],
  });

  assert.ok(csv.includes('"\'=HYPERLINK(""https://example.com"")"'));
  assert.ok(csv.includes('"\'  +SUM(A1:A2)"'));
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
