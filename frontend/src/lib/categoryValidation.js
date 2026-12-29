export function validateCategoryForm(form) {
  const value = form && typeof form === "object" ? form : {};
  const errors = {};
  const name = typeof value.name === "string" ? value.name.trim() : "";
  if (!name || name.length > 80) errors.name = "Enter a category name of 1 to 80 characters.";
  if (!["income", "expense"].includes(value.type)) errors.type = "Choose a valid category type.";
  if (typeof value.color !== "string" || !/^#[\da-f]{6}$/i.test(value.color)) errors.color = "Choose a valid category color.";
  return { isValid: Object.keys(errors).length === 0, errors, value: { name, type: value.type, color: value.color } };
}

