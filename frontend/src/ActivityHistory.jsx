import { useEffect, useRef, useState } from "react";
import { useLanguage } from "./LanguageContext.jsx";
import { getActivityHistory } from "./lib/api.js";

const entities = { transaction: "Transaction", category: "Category", budget: "Budget", savings_goal: "Savings goal" };
const actions = { created: "Created", updated: "Updated", deleted: "Deleted" };

export default function ActivityHistory({ revision = 0, active }) {
  const { t, language } = useLanguage();
  const section = useRef(null);
  const [opened, setOpened] = useState(false);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("idle");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    if (active) setOpened(true);
  }, [active]);
  useEffect(() => {
    if (!section.current || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setOpened(true); });
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!opened) return undefined;
    let cancelled = false;
    setStatus("loading");
    getActivityHistory(page, 20).then((data) => {
      if (!cancelled) { setResult(data); setStatus("ready"); }
    }).catch(() => {
      if (!cancelled) { setResult(null); setStatus("error"); }
    });
    return () => { cancelled = true; };
  }, [opened, page, revision, refresh]);
  const formatter = new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
    dateStyle: "medium", timeStyle: "short",
  });
  return (
    <section ref={section} className="panel activity-history" id="activity" aria-labelledby="activity-heading">
      <div className="panel-heading">
        <div><h3 id="activity-heading">{t("Activity History")}</h3><p>{t("Recent changes to your financial records")}</p></div>
        <button type="button" className="secondary-button" onClick={() => setRefresh((n) => n + 1)}>{t("Refresh")}</button>
      </div>
      {status === "loading" && <p role="status">{t("Loading…")}</p>}
      {status === "error" && <p className="transaction-error" role="alert">{t("Activity history is temporarily unavailable.")}</p>}
      {status === "ready" && !result?.events?.length && <p className="transaction-state">{t("No activity recorded yet.")}</p>}
      {status === "ready" && result?.events?.length > 0 && (
        <ul className="activity-list">
          {result.events.map((event) => (
            <li key={event._id}>
              <span><strong>{t(entities[event.entityType] || "Record")}</strong> · {t(actions[event.eventType.split(".")[1]] || "Updated")}</span>
              <time dateTime={event.timestamp}>{formatter.format(new Date(event.timestamp))}</time>
            </li>
          ))}
        </ul>
      )}
      {status === "ready" && result?.total > result?.limit && (
        <div className="activity-pagination">
          <button type="button" className="secondary-button" disabled={page <= 1} onClick={() => setPage((n) => n - 1)}>{t("Previous")}</button>
          <span>{t("Page")} {page}</span>
          <button type="button" className="secondary-button" disabled={page * result.limit >= result.total} onClick={() => setPage((n) => n + 1)}>{t("Next")}</button>
        </div>
      )}
    </section>
  );
}
