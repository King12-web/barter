import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { text, suspensionState } from "../../lib/safe.js";
import { REASON_LABELS } from "../../lib/reports.js";

const STATUSES = [["pending", "Pending"], ["accepted", "Accepted"], ["completed", "Completed"], ["declined", "Declined"]];
const DAY = 24 * 60 * 60 * 1000;

function Overview() {
  const { profiles, trades, reports, threads, nameOf } = useOutletContext();
  const [now] = useState(() => Date.now());

  const joinedThisWeek = profiles.filter((p) => now - new Date(p.joined).getTime() < 7 * DAY).length;
  const count = (status) => trades.filter((t) => t.status === status).length;
  const openReports = reports.filter((r) => r.status === "open");
  const unread = threads.filter((t) => t.adminUnread);
  const appeals = unread.filter((t) => t.type === "appeal").length;
  const suspended = profiles.map((p) => ({ p, s: suspensionState(p) })).filter((x) => x.s !== null);
  const endingSoon = suspended.filter((x) => x.s.until.getTime() - now < 2 * DAY);

  const attention = [
    ...unread.map((t) => ({
      key: t.id, title: `${t.type === "appeal" ? "Appeal" : "Message"} from ${text(t.userName, "a student")}`,
      detail: text(t.lastMessage), to: `/admin/support?thread=${t.id}`, action: "Reply",
    })),
    ...openReports.map((r) => ({
      key: r.id, title: `Report against ${nameOf(r.reportedUid)}`,
      detail: REASON_LABELS[r.reason] || "Other", to: `/admin/reports?report=${r.id}`, action: "Review",
    })),
    ...endingSoon.map(({ p, s }) => ({
      key: p.uid, title: `Suspension ending ${s.label}`, detail: nameOf(p.uid), to: `/admin/users?user=${p.uid}`, action: "View",
    })),
  ].slice(0, 8);

  return (
    <>
      <h1>Overview</h1>
      <div className="admin-stats">
        <Link className="admin-card stat" to="/admin/users"><span>Students</span><strong>{profiles.length}</strong><em>{joinedThisWeek} joined this week</em></Link>
        <div className="admin-card stat"><span>Active trades</span><strong>{count("pending") + count("accepted")}</strong><em>{count("pending")} awaiting a reply</em></div>
        <Link className="admin-card stat alert" to="/admin/reports"><span>Open reports</span><strong>{openReports.length}</strong><em>{suspended.length} suspended now</em></Link>
        <Link className="admin-card stat info" to="/admin/support"><span>Unanswered messages</span><strong>{unread.length}</strong><em>{appeals} appeal{appeals === 1 ? "" : "s"} waiting</em></Link>
      </div>

      <div className="admin-columns">
        <section className="admin-card wide">
          <h2>Needs your attention</h2>
          {attention.length === 0 && <p className="muted">Nothing waiting. Nice work.</p>}
          {attention.map((item) => (
            <div className="admin-row" key={item.key}>
              <div><b>{item.title}</b><p className="muted clip">{item.detail}</p></div>
              <Link className="admin-btn outline" to={item.to}>{item.action}</Link>
            </div>
          ))}
        </section>

        <section className="admin-card">
          <h2>Trades by status</h2>
          {STATUSES.map(([status, label]) => (
            <div key={status}>
              <div className="admin-bar-label"><span>{label}</span><b>{count(status)}</b></div>
              <div className="admin-bar"><div style={{ width: trades.length ? `${(count(status) / trades.length) * 100}%` : 0 }}></div></div>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}

export default Overview;
