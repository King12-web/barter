import { useState } from "react";
import ActionButton from "../../components/ActionButton.jsx";
import { warnUser, suspendUser, dismissReports } from "../../lib/admin.js";

const LENGTHS = [
  { value: "3", label: "3 days" },
  { value: "7", label: "1 week" },
  { value: "30", label: "1 month" },
  { value: "none", label: "Until further notice" },
];

/* Warn or suspend one student (and, from a report, dismiss it).
   Give it a `key` so the fields reset when the selection changes. */
function ModerationForm({ uid, name, reportIds = [], act, canDismiss = false }) {
  const [reason, setReason] = useState("");
  const [length, setLength] = useState("7");
  const [error, setError] = useState("");

  async function run(kind) {
    const message = reason.trim();
    if (message === "") { setError("Write the reason the student will see."); return; }
    setError("");
    if (kind === "warn") {
      await act(() => warnUser(uid, message, reportIds), `Warning sent to ${name}`);
      return;
    }
    const days = length === "none" ? null : Number(length);
    const label = LENGTHS.find((l) => l.value === length).label.toLowerCase();
    if (!window.confirm(`Suspend ${name} (${label})?`)) return;
    await act(() => suspendUser(uid, days, message, reportIds), `${name} suspended`);
  }

  return (
    <div className="admin-form">
      <label>
        Reason the student will see
        <textarea rows="3" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)}
          placeholder="Explain briefly, without naming or quoting whoever reported them" />
      </label>
      <label>
        Suspension length
        <select value={length} onChange={(e) => setLength(e.target.value)}>
          {LENGTHS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
        </select>
      </label>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="admin-actions">
        {canDismiss && (
          <ActionButton className="admin-btn outline" onClick={() => act(() => dismissReports(reportIds), "Report dismissed")}>Dismiss</ActionButton>
        )}
        <ActionButton className="admin-btn warn" onClick={() => run("warn")}>Send warning</ActionButton>
        <ActionButton className="admin-btn danger" onClick={() => run("suspend")}>Suspend</ActionButton>
      </div>
    </div>
  );
}

export default ModerationForm;
