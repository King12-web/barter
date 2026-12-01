import { useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import ChatThread from "../../components/ChatThread.jsx";
import ActionButton from "../../components/ActionButton.jsx";
import BackToList from "./BackToList.jsx";
import { useNarrowScreen } from "../../lib/useNarrowScreen.js";
import { liftSuspension } from "../../lib/admin.js";
import { setThreadStatus, sendMessage } from "../../lib/support.js";
import { text, suspensionState, formatDateTime } from "../../lib/safe.js";

function Inbox() {
  const { threads, threadsError, admin, nameOf, profileOf, act } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState("open");

  const visible = threads.filter((t) => filter === "all" || t.status === filter);
  /* Phones show the list until a conversation is tapped. Opening one
     marks it read, so nothing may be opened behind the list. */
  const narrow = useNarrowScreen();
  const wanted = params.get("thread") ?? (narrow ? null : visible[0]?.id ?? null);
  const [showActions, setShowActions] = useState(false);
  const thread = threads.find((t) => t.id === wanted) ?? null;

  /* Thread ids are "<uid>_<type>", so "Message student" can open a
     conversation that doesn't exist yet. */
  const [ownerUid, type] = wanted ? wanted.split("_") : [null, null];
  const owner = ownerUid ? profileOf(ownerUid) : null;
  const suspension = suspensionState(owner);
  const valid = owner !== null && (type === "help" || type === "appeal") && (thread !== null || type === "help");

  async function uphold() {
    await act(async () => {
      const sent = await sendMessage({
        threadId: thread.id, exists: true, role: "admin", myUid: admin.uid, ownerUid, ownerName: owner.name, type,
        body: "We've reviewed your appeal and the decision stands.",
      });
      return sent.ok ? setThreadStatus(thread.id, "resolved") : sent;
    }, "Decision sent and appeal resolved");
  }

  return (
    <>
      <h1 className={params.get("thread") ? "admin-hide-narrow" : ""}>Support inbox</h1>
      {threadsError && <p className="admin-warning">{threadsError}</p>}
      <div className={"admin-toolbar" + (params.get("thread") ? " admin-hide-narrow" : "")}>
        {[["open", "Open"], ["resolved", "Resolved"], ["all", "All"]].map(([value, label]) => (
          <button key={value} type="button" className="admin-chip" aria-pressed={filter === value}
            onClick={() => { setFilter(value); setParams({}); }}>{label}</button>
        ))}
      </div>

      <div className={"admin-columns stretch admin-split" + (params.get("thread") ? " has-selection" : "")}>
        <div className="admin-list admin-master">
          {visible.length === 0 && <p className="muted">No conversations here.</p>}
          {visible.map((t) => (
            <button key={t.id} type="button" className="admin-item" aria-pressed={wanted === t.id} onClick={() => { setShowActions(false); setParams({ thread: t.id }); }}>
              <b>{text(t.userName, "Student")}{t.adminUnread && <i aria-label="Unread"></i>}</b>
              <span><em className={"admin-tag " + (t.type === "appeal" ? "suspended" : "active")}>{t.type === "appeal" ? "Appeal" : "Help"}</em> {formatDateTime(t.lastMessageAt)}</span>
              <span className="clip">{text(t.lastMessage)}</span>
            </button>
          ))}
        </div>

        {valid ? (
          <div className={"admin-detail admin-conversation" + (showActions ? " show-actions" : "")}>
            <BackToList label="All conversations" onClick={() => setParams({})} />
            <section className="admin-card chat-card" aria-label={"Conversation with " + nameOf(ownerUid)}>
              <div className="chat-title">
                <div>
                  <b>{nameOf(ownerUid)}</b>
                  <p className="muted">{type === "appeal" ? "Appeal" : "Help"}{thread ? ` · ${thread.status}` : " · new conversation"}</p>
                </div>
                <button type="button" className="admin-btn outline admin-actions-toggle" aria-expanded={showActions}
                  onClick={() => setShowActions((open) => !open)}>
                  {showActions ? "Hide actions" : "Actions"}
                </button>
              </div>
              <ChatThread key={wanted} threadId={wanted} thread={thread} role="admin" myUid={admin.uid}
                ownerUid={ownerUid} ownerName={text(owner.name, "Student")} type={type} emptyHint="Send the first message to this student." />
            </section>

            <aside className="admin-card side" aria-label="Actions">
              <h2>{type === "appeal" ? "Decision" : "Actions"}</h2>
              <p className="muted">
                {suspension ? `Suspended until ${suspension.label}: ${suspension.reason || "no reason given"}` : "Not currently suspended."}
              </p>
              {suspension && (
                <ActionButton className="admin-btn success" onClick={() => act(() => liftSuspension(ownerUid), "Suspension lifted")}>Lift suspension</ActionButton>
              )}
              {type === "appeal" && thread?.status === "open" && (
                <ActionButton className="admin-btn danger" onClick={uphold}>Uphold decision</ActionButton>
              )}
              {thread && (
                <ActionButton className="admin-btn outline"
                  onClick={() => act(() => setThreadStatus(thread.id, thread.status === "open" ? "resolved" : "open"), thread.status === "open" ? "Marked resolved" : "Reopened")}>
                  {thread.status === "open" ? "Mark resolved" : "Reopen"}
                </ActionButton>
              )}
              <Link className="admin-btn outline" to={`/admin/users?user=${ownerUid}`}>View student</Link>
            </aside>
          </div>
        ) : (
          <section className="admin-card wider admin-detail">
            <BackToList label="All conversations" onClick={() => setParams({})} />
            <p className="muted">Select a conversation.</p>
          </section>
        )}
      </div>
    </>
  );
}

export default Inbox;
