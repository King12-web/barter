import { useMyChats, unreadFor } from "../../lib/tradeChat.js";

function signedInUid() {
  try {
    return JSON.parse(localStorage.getItem("currentUser") || "null")?.uid || null;
  } catch {
    return null;
  }
}

/* Unread trade messages, shown on every "Trades" nav button. */
function TradeBadge() {
  const uid = signedInUid();
  const chats = useMyChats(uid);
  const total = Object.values(chats).reduce((sum, chat) => sum + unreadFor(chat, uid), 0);
  if (total === 0) return null;
  return (
    <span className="trade-badge" aria-label={total + " unread " + (total === 1 ? "message" : "messages")}>
      {total > 9 ? "9+" : total}
    </span>
  );
}

export default TradeBadge;
