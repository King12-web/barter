import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import Loading from "../../components/Loading.jsx";
import ActionButton from "../../components/ActionButton.jsx";
import { getAllSuggestions, markSuggestionReviewed } from "../../lib/suggestions.js";
import { text, formatDateTime } from "../../lib/safe.js";

function Suggestions() {
  const { act } = useOutletContext();
  const [items, setItems] = useState(null);

  const load = useCallback(() => getAllSuggestions().then((r) => setItems(r.ok ? r.data : [])), []);
  useEffect(() => { load(); }, [load]);

  const sorted = items ? [...items].sort((a, b) => (a.status === "new" ? 0 : 1) - (b.status === "new" ? 0 : 1)) : [];

  return (
    <>
      <h1>Suggestions</h1>
      {items === null && <Loading label="Loading suggestions..." />}
      {items !== null && items.length === 0 && <p className="muted">No suggestions yet.</p>}
      {sorted.map((s) => (
        <div className={"admin-card" + (s.status === "new" ? "" : " faded")} key={s.id}>
          <p>{text(s.text)}</p>
          <p className="muted">{text(s.name, "Student")} · {formatDateTime(s.createdAt)}</p>
          {s.status === "new" && (
            <div className="admin-actions">
              <ActionButton className="admin-btn outline"
                onClick={async () => {
                  const ok = await act(() => markSuggestionReviewed(s.id), "Marked reviewed");
                  if (ok) await load();
                }}>Mark reviewed</ActionButton>
            </div>
          )}
        </div>
      ))}
    </>
  );
}

export default Suggestions;
