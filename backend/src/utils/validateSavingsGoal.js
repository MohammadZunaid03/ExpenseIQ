const AMOUNT_PATTERN = /^(?:0|[1-9]\\d{0,9})(?:\\.\\d{1,2})?$/;
const DATE_PATTERN = /^\\d{4}-\\d{2}-\\d{2}$/;

function validDate(value) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function amountText(value) {
  return typeof value === "number" || typeof value === "string" ? String(value).trim() : "";
}

export function validateSavingsGoal(input = {}) {
  const source = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const errors = {};
  const name = typeof source.name === "string" ? source.name.trim() : "";
  const targetText = amountText(source.targetAmount);
  const currentText = source.currentAmount == null || source.currentAmount === ""
    ? "0"
    : amountText(source.currentAmount);
  const targetAmount = Number(targetText);
  const currentAmount = Number(currentText);
  const targetDate = source.targetDate == null || source.targetDate === "" ? null : source.targetDate;

  if (!name || name.length > 120) errors.name = "Name is required and must be 120 characters or fewer.";
  if (!AMOUNT_PATTERN.test(targetText) || !Number.isFinite(targetAmount) || targetAmount <= 0) {
    errors.targetAmount = "Enter a positive target with up to two decimal places.";
  }
  if (!AMOUNT_PATTERN.test(currentText) || !Number.isFinite(currentAmount) || currentAmount < 0) {
    errors.currentAmount = "Current savings must be zero or more with up to two decimal places.";
  }
  if (Number.isFinite(targetAmount) && Number.isFinite(currentAmount) && currentAmount > targetAmount) {
    errors.currentAmount = "Current savings cannot exceed the target amount.";
  }
  if (targetDate !== null && !validDate(targetDate)) errors.targetDate = "Enter a valid target date.";

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    value: {
      name,
      targetAmount: Number.isFinite(targetAmount) ? targetAmount.toFixed(2) : "0.00",
      currentAmount: Number.isFinite(currentAmount) ? currentAmount.toFixed(2) : "0.00",
      targetDate,
    },
  };
}

export function isValidSavingsGoalId(value) {
  return typeof value === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
