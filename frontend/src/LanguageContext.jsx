import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { translate } from "./lib/translations.js";


const LanguageContext = createContext(null);
export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    try { return localStorage.getItem("expenseiq_language") === "hi" ? "hi" : "en"; }
    catch { return "en"; }
  });
  useEffect(() => {
    try { localStorage.setItem("expenseiq_language", language); } catch { /* storage may be unavailable */ }
    document.documentElement.lang = language;
  }, [language]);
  const value = useMemo(() => ({
    language,
    setLanguage,
    t: (value) => translate(language, value)
  }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}
