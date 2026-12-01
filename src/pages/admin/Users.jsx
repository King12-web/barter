import { useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import ActionButton from "../../components/ActionButton.jsx";
import ModerationForm from "./ModerationForm.jsx";
import BackToList from "./BackToList.jsx";
import { liftSuspension } from "../../lib/admin.js";
import { threadIdFor } from "../../lib/support.js";
import { text, list, suspensionState } from "../../lib/safe.js";

const FILTERS = ["All", "Reported", "Suspended"];

function Users() {
  const { profiles, trades, reports, act } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const rows = profiles.map((p) => {
    const mine = trades.filter((t) => t.proposerUid === p.uid || t.receiverUid === p.uid);
    const against = reports.filter((r) => r.reportedUid === p.uid);
    const suspension = suspensionState(p);
    const openReports = against.filter((r) => r.status === "open").length;
    const status = suspension ? "Suspended" : openReports > 0 ? "Reported" : "Active";
    return { ...p, name: text(p.name, "Unnamed"), campus: text(p.institution, "Not set"), tradeList: mine, against, openReports, suspension, status };
  }).sort((a, b) => a.name.localeCompare(b.name));

  const term = search.trim().toLowerCase();
  const visible = rows.filter((r) =>
    (filter === "All" || r.status === filter) &&
    (term === "" || r.name.toLowerCase().includes(term) || r.campus.toLowerCase().includes(term)));

  const selected = rows.find((r) => r.uid === params.get("user")) ?? null;

  return (
    <>
      <h1 className={selected ? "admin-hide-narrow" : ""}>Users</h1>
      <div className={"admin-toolbar" + (selected ? " admin-hide-narrow" : "")}>
        <label className="admin-search">
          Search by name or campus
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        {FILTERS.map((f) => (
          <button key={f} type="button" className="admin-chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>

      <div className={"admin-columns admin-split" + (selected ? " has-selection" : "")}>
        <div className="admin-card wide table admin-master">
          <table>
            <thead><tr><th>Student</th><th>Campus</th><th>Trades</th><th>Status</th></tr></thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.uid} className={selected?.uid === r.uid ? "selected" : ""}>
                  <td className="cell-name"><button type="button" onClick={() => setParams({ user: r.uid })}>{r.name}</button></td>
                  <td className="cell-campus">{r.campus}</td>
                  <td className="cell-trades">{r.tradeList.length}<span className="admin-short"> trade{r.tradeList.length === 1 ? "" : "s"}</span></td>
                  <td className="cell-status"><span className={"admin-tag " + r.status.toLowerCase()}>{r.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {visible.length === 0 && <p className="muted pad">No students match.</p>}
        </div>

        <aside className="admin-card admin-detail" aria-label="Selected student">
          {selected !== null && <BackToList label="All students" onClick={() => setParams({})} />}
          {selected === null ? <p className="muted">Select a student to see details.</p> : (
            <>
              <div>
                <h2>{selected.name}{selected.isAdmin === true && <span className="admin-tag active">Admin</span>}</h2>
                <p className="muted">{selected.campus}</p>
              </div>
              <div className="admin-figures">
                <div><strong>{typeof selected.rating === "number" ? selected.rating : "New"}</strong><span>Rating</span></div>
                <div><strong>{selected.tradeList.length}</strong><span>Trades</span></div>
                <div><strong>{selected.against.length}</strong><span>Reports</span></div>
              </div>
              <p className="muted">Offers: {list(selected.offers).join(", ") || "nothing listed"}</p>
              <p className="muted">Needs: {list(selected.needs).join(", ") || "nothing listed"}</p>
              {selected.warnedAt && <p className="muted">Last warning: {text(selected.warningReason, "no reason given")}</p>}

              {selected.openReports > 0 && (
                <Link className="admin-btn outline" to="/admin/reports">Review {selected.openReports} open report{selected.openReports === 1 ? "" : "s"}</Link>
              )}

              {selected.suspension && (
                <>
                  <div className="admin-notice">
                    <b>Suspended until {selected.suspension.label}</b>
                    <p>Reason: {selected.suspension.reason || "none given"}</p>
                  </div>
                  <ActionButton className="admin-btn success" onClick={() => act(() => liftSuspension(selected.uid), "Suspension lifted")}>Lift suspension</ActionButton>
                </>
              )}

              {selected.isAdmin === true
                ? <p className="muted">Admin accounts can't be moderated here.</p>
                : <ModerationForm key={selected.uid} uid={selected.uid} name={selected.name} act={act} />}

              <Link className="admin-btn outline" to={`/admin/support?thread=${threadIdFor(selected.uid, "help")}`}>Message student</Link>
            </>
          )}
        </aside>
      </div>
    </>
  );
}

export default Users;
