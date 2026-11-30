import { useState, useEffect, useRef } from "react";
import { subscribeMessages, sendMessage, markThreadRead, MAX_MESSAGE } from "../lib/support.js";
import { text, formatDateTime } from "../lib/safe.js";
import Loading from "./Loading.jsx";
import Spinner from "./Spinner.jsx";
import "../chat.css";

/* One conversation: live messages plus a reply box. Used by the
   student's Support page and the admin inbox. Give it a `key` of
   the thread id so switching conversations starts fresh. */
function ChatThread({ threadId, thread, role, myUid, ownerUid, ownerName, type, emptyHint }) {
  const [messages, setMessages] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const listRef = useRef(null);

  useEffect(() => subscribeMessages(
    threadId,
    setMessages,
    () => setLoadError("Chat isn't available right now. Please try again later."),
  ), [threadId]);

  useEffect(() => {
    const box = listRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages]);

  const unread = role === "admin" ? thread?.adminUnread : thread?.userUnread;
  useEffect(() => {
    if (unread) markThreadRead(threadId, role);
  }, [unread, threadId, role]);

  async function handleSend(event) {
    event.preventDefault();
    const body = draft.trim();
    if (body === "" || sending) return;
    setSending(true);
    setSendError("");
    const result = await sendMessage({
      threadId, exists: thread !== null, role, myUid, ownerUid, ownerName, type, body,
    });
    setSending(false);
    if (result.ok) setDraft("");
    else setSendError(result.message);
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) handleSend(event);
  }

  return (
    <div className="chat">
      <div className="chat-messages" ref={listRef} aria-live="polite">
        {loadError && <p className="chat-note">{loadError}</p>}
        {!loadError && messages === null && <Loading label="Loading messages..." />}
        {messages !== null && messages.length === 0 && <p className="chat-note">{emptyHint}</p>}
        {messages?.map((m) => {
          const mine = m.senderRole === role;
          const who = mine ? "You" : m.senderRole === "admin" ? "Support" : ownerName;
          return (
            <div key={m.id} className={"chat-bubble" + (mine ? " mine" : "")}>
              <p>{text(m.text)}</p>
              <span>{who} · {formatDateTime(m.createdAt)}</span>
            </div>
          );
        })}
      </div>

      {sendError && <p className="chat-error" role="alert">{sendError}</p>}
      <form className="chat-form" onSubmit={handleSend}>
        <textarea
          aria-label="Message" rows="1" maxLength={MAX_MESSAGE} placeholder="Write a message"
          value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={handleKeyDown}
          disabled={loadError !== ""}
        />
        <button type="submit" aria-label="Send" disabled={sending || draft.trim() === "" || loadError !== ""}>
          {sending ? <Spinner size={18} /> : (
            <svg className="icon" viewBox="0 0 24 24"><path d="M22 2 11 13" /><path d="M22 2 15 22 11 13 2 9 22 2z" /></svg>
          )}
        </button>
      </form>
    </div>
  );
}

export default ChatThread;
