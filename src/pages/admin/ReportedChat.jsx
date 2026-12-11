import { useState, useEffect } from "react";
import { subscribeChatMessages } from "../../lib/tradeChat.js";
import { text, formatDateTime } from "../../lib/safe.js";

/* The trade chat behind a report. The Firestore rules only let an
   admin read it once one of the two students has reported it. */
function ReportedChat({ tradeId, nameOf }) {
  const [messages, setMessages] = useState(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => subscribeChatMessages(tradeId, setMessages, () => setUnavailable(true)), [tradeId]);

  if (unavailable || messages?.length === 0) return <p className="muted">There is no chat to show for this trade.</p>;
  if (messages === null) return <p className="muted">Loading their chat...</p>;

  return (
    <div className="admin-quote">
      <small>THEIR TRADE CHAT · ADMINS ONLY</small>
      <div style={{ maxHeight: "280px", overflowY: "auto" }}>
        {messages.map((m) => (
          <p key={m.id} style={{ marginTop: "8px", overflowWrap: "anywhere" }}>
            <b>{nameOf(m.senderUid)}:</b> {text(m.text)} <span className="muted">{formatDateTime(m.createdAt)}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

export default ReportedChat;
