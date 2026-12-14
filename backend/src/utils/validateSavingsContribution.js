const AMOUNT_PATTERN = /^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/;

export function validateSavingsContribution(input = {}) {
  const source = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const amountText = typeof source.amount === "number" || typeof source.amount === "string"
    ? String(source.amount).trim()
    : "";
  const amount = Number(amountText);
  const note = source.note == null ? "" : source.note;

  const errors = {};
  if (!AMOUNT_PATTERN.test(amountText) || !Number.isFinite(amount) || amount <= 0) {
    errors.amount = "Enter a positive contribution with up to two decimal places.";
  }
  if (typeof note !== "string" || note.length > 240) {
    errors.note = "Contribution note must be 240 characters or fewer.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    value: {
      amount: Number.isFinite(amount) ? amount.toFixed(2) : "0.00",
      note: typeof note === "string" ? note.trim() || null : null,
    },
  };
}
