const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PASSWORD_BYTES = 72;

export function validateRegistration(input = {}) {
  const source = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const errors = {};

  const fullName = typeof source.fullName === "string" ? source.fullName.trim() : "";
  const email = typeof source.email === "string" ? source.email.trim() : "";
  const password = typeof source.password === "string" ? source.password : "";

  if (fullName.length < 2 || fullName.length > 80) {
    errors.fullName = "Name must be between 2 and 80 characters.";
  }

  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (password.length < 8) {
    errors.password = "Password must contain at least 8 characters.";
  } else if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
    errors.password = "Password must not exceed 72 bytes.";
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}
