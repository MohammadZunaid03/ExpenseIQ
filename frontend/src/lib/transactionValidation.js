const AMOUNT_PATTERN = /^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(value) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateTransactionForm(values) {
  const form = values && typeof values === "object" ? values : {};
  const errors = {};
  const amount = typeof form.amount === "string" ? form.amount.trim() : String(form.amount ?? "");
  const title = typeof form.title === "string" ? form.title.trim() : "";

  if (!["income", "expense"].includes(form.type)) errors.type = "Choose income or expense.";
  if (!AMOUNT_PATTERN.test(amount) || Number(amount) <= 0) {
    errors.amount = "Enter a positive amount with up to two decimal places.";
  }
  if (!title || title.length > 160) errors.title = "Enter a title (maximum 160 characters).";
  if (typeof form.description !== "string" || form.description.length > 2000) {
    errors.description = "Description must be 2,000 characters or fewer.";
  }
  if (typeof form.paymentMethod !== "string" || form.paymentMethod.length > 30) {
    errors.paymentMethod = "Payment method must be 30 characters or fewer.";
  }
  if (!isValidDate(form.transactionDate)) errors.transactionDate = "Choose a valid date.";

  return { isValid: Object.keys(errors).length === 0, errors };
}
