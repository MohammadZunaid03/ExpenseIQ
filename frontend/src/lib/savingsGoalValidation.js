const AMOUNT_PATTERN = /^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(value) {
  if (!DATE_PATTERN.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateSavingsGoalForm(form = {}) {
  const name = typeof form.name === "string" ? form.name.trim() : "";
  const targetAmount = typeof form.targetAmount === "string" ? form.targetAmount.trim() : String(form.targetAmount ?? "");
  const currentAmount = typeof form.currentAmount === "string" ? form.currentAmount.trim() : String(form.currentAmount ?? "0");

  if (!name || name.length > 120) return "Enter a goal name of 1 to 120 characters.";
  if (!AMOUNT_PATTERN.test(targetAmount) || Number(targetAmount) <= 0) {
    return "Enter a positive target amount with up to two decimal places.";
  }
  if (!AMOUNT_PATTERN.test(currentAmount) || Number(currentAmount) < 0) {
    return "Enter a valid current savings amount with up to two decimal places.";
  }
  if (Number(currentAmount) > Number(targetAmount)) {
    return "Current savings cannot exceed the target.";
  }
  if (form.targetDate && (typeof form.targetDate !== "string" || !isValidDate(form.targetDate))) {
    return "Choose a valid target date.";
  }

  return "";
}
