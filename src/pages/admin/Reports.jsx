import { useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import ModerationForm from "./ModerationForm.jsx";
import BackToList from "./BackToList.jsx";
import ReportedChat from "./ReportedChat.jsx";
import { REASON_LABELS } from "../../lib/reports.js";
import { threadIdFor } from "../../lib/support.js";
import { text, formatDateTime } from "../../lib/safe.js";

function Reports() {
  const { reports, trades, nameOf, profileOf, act } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState("open");

  const visible = reports.filter((r) => filter === "all" || r.status === filter);
  const picked = visible.find((r) => r.id === params.get("report")) ?? null;
  /* Wide screens preview the first report; phones wait for a tap. */
  const selected = picked ?? visible[0] ?? null;

  /* Names are looked up from profiles by account ID, never taken
     from the report itself, which the reporter writes. */
  const trade = selected ? trades.find((t) => t.id === selected.tradeId) : null;
  const total = selected ? reports.filter((r) => r.reportedUid === selected.reportedUid).length : 0;
  const reportedIsProposer = trade?.proposerUid === selected?.reportedUid;

  return (
    <>
      <h1 className={picked ? "admin-hide-narrow" : ""}>Reports</h1>
      <div className={"admin-toolbar" + (picked ? " admin-hide-narrow" : "")}>
        {[["open", "Open"], ["reviewed", "Reviewed"], ["all", "All"]].map(([value, label]) => (
          <button key={value} type="button" className="admin-chip" aria-pressed={filter === value}
            onClick={() => { setFilter(value); setParams({}); }}>{label}</button>
        ))}
      </div>

      <div className={"admin-columns admin-split" + (picked ? " has-selection" : "")}>
        <div className="admin-list admin-master">
          {visible.length === 0 && <p className="muted">No reports here.</p>}
          {visible.map((r) => (
            <button key={r.id} type="button" className="admin-item" aria-pressed={selected?.id === r.id} onClick={() => setParams({ report: r.id })}>
              <b>{nameOf(r.reportedUid)}</b>
              <span>{REASON_LABELS[r.reason] || "Other"} · {formatDateTime(r.createdAt)}</span>
            </button>
          ))}
        </div>

        {selected && (
          <section className="admin-card wider admin-detail" aria-live="polite">
            <BackToList label="All reports" onClick={() => setParams({})} />
            <div>
              <h2>{nameOf(selected.reportedUid)}</h2>
              <p className="muted">{REASON_LABELS[selected.reason] || "Other"} · {total} report{total === 1 ? "" : "s"} against this student</p>
            </div>

            <div className="admin-quote">
              <small>REPORTED BY {nameOf(selected.reporterUid).toUpperCase()} · ADMINS ONLY</small>
              <p>{text(selected.details, "No extra details given.")}</p>
            </div>

            {trade ? (
              <div>
                <div className="admin-swap">
                  <div className="give"><small>{nameOf(selected.reportedUid)} gives</small><b>{text(reportedIsProposer ? trade.offeredSkill : trade.requestedSkill, "Not stated")}</b></div>
                  <div className="get"><small>{nameOf(selected.reporterUid)} gives</small><b>{text(reportedIsProposer ? trade.requestedSkill : trade.offeredSkill, "Not stated")}</b></div>
                </div>
                <p className="muted">Trade status: {text(trade.status, "unknown")} · Terms: {text(trade.terms, "none")}</p>
              </div>
            ) : <p className="muted">The related trade couldn't be found.</p>}

            {trade && <ReportedChat key={trade.id} tradeId={trade.id} nameOf={nameOf} />}

            {selected.status !== "open" ? (
              <p className="admin-notice">Reviewed{selected.action ? ` — ${selected.action}` : ""}.</p>
            ) : profileOf(selected.reportedUid) === null ? (
              <p className="muted">This account no longer has a profile.</p>
            ) : (
              <ModerationForm key={selected.id} uid={selected.reportedUid} name={nameOf(selected.reportedUid)} reportIds={[selected.id]} act={act} canDismiss />
            )}

            <Link className="admin-btn outline" to={`/admin/support?thread=${threadIdFor(selected.reportedUid, "help")}`}>Ask the student a question first</Link>
          </section>
        )}
      </div>
    </>
  );
}

export default Reports;
