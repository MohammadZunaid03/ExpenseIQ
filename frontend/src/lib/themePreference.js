export const THEME_STORAGE_KEY = "expenseiq_theme";

export function getInitialTheme(storage) {
  try {
    const stored = (storage ?? globalThis.localStorage)?.getItem(THEME_STORAGE_KEY);
    return stored === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function applyTheme(theme, root, storage) {
  const selectedTheme = theme === "dark" ? "dark" : "light";
  const documentRoot = root ?? globalThis.document?.documentElement;
  if (documentRoot) {
    documentRoot.dataset.theme = selectedTheme;
    documentRoot.style.colorScheme = selectedTheme;
  }
  try {
    (storage ?? globalThis.localStorage)?.setItem(THEME_STORAGE_KEY, selectedTheme);
  } catch {
    // Storage may be disabled; the current page still receives the theme.
  }
}

