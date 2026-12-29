import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";
import "./activity.css";
import { LanguageProvider } from "./LanguageContext.jsx";
import { applyTheme, getInitialTheme } from "./lib/themePreference.js";

applyTheme(getInitialTheme());

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <LanguageProvider><App /></LanguageProvider>
  </React.StrictMode>,
);

