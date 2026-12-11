import { useState, useEffect, useRef } from "react";
import Avatar from "./Avatar.jsx";
import ActionButton from "../ActionButton.jsx";
import Loading from "../Loading.jsx";
import Spinner from "../Spinner.jsx";
import { ChevronLeft } from "./Icons.jsx";
import {
  subscribeChat, subscribeChatMessages, sendTradeMessage, markChatRead, unreadFor, MAX_TRADE_MESSAGE,
} from "../../lib/tradeChat.js";
import { getMySuspension } from "../../lib/suspension.js";
import { text, formatDateTime } from "../../lib/safe.js";
import "../../chat.css";

const QUICK = ["When are you free?", "Where should we meet?", "I'm on my way"];

/* One trade's conversation. Give it a `key` of the trade id so
   switching conversations starts fresh. */
function TradeChat({ trade, uid, onClose, onComplete, onReport }) {
  const [chat, setChat] = useState(undefined); // undefined = loading, null = no messages yet
  const [messages, setMessages] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const listRef = useRef(null);
  const boxRef = useRef(null);

  // On a wide screen, bring the whole conversation (and its send box) into view.
  useEffect(() => {
    boxRef.current?.scrollIntoView({ block: "nearest" });
  }, []);

  const iProposed = trade.proposerUid === uid;
  const theirName = text(iProposed ? trade.receiverName : trade.proposerName, "Student");
  const theirFirst = theirName.split(" ")[0];
  const theirPhoto = iProposed ? trade.receiverPhoto : trade.proposerPhoto;
  const give = text(iProposed ? trade.offeredSkill : trade.requestedSkill);
  const get = text(iProposed ? trade.requestedSkill : trade.offeredSkill);
  const open = trade.status === "accepted";

  useEffect(() => {
    const fail = () => setLoadError("Chat isn't available right now. Please try again later.");
    const stopChat = subscribeChat(trade.id, setChat, fail);
    const stopMessages = subscribeChatMessages(trade.id, setMessages, fail);
    return () => { stopChat(); stopMessages(); };
  }, [trade.id]);

  useEffect(() => {
    const box = listRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages]);

  const unread = unreadFor(chat, uid);
  useEffect(() => {
    if (unread > 0) markChatRead(trade, uid);
  }, [unread, trade, uid]);

  async function send(value) {
    const body = value.trim().slice(0, MAX_TRADE_MESSAGE);
    if (body === "" || sending || chat === undefined) return;
    setSending(true);
    setSendError("");
    const result = await sendTradeMessage({ trade, myUid: uid, exists: chat !== null, body });
    if (result.ok) {
      setDraft((current) => (current === value ? "" : current));
    } else {
      const suspension = await getMySuspension();
      setSendError(suspension ? "Your account is suspended, so you can't send messages." : result.message);
    }
    setSending(false);
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send(draft);
    }
  }

  return (
    <section className="bd-chat" ref={boxRef} aria-label={"Chat with " + theirName}>
      <div className="bd-chat-head">
        <button type="button" className="bd-chat-ib" aria-label="Back to trades" onClick={onClose}><ChevronLeft /></button>
        <Avatar person={{ name: theirName, photoURL: theirPhoto, uid: iProposed ? trade.receiverUid : trade.proposerUid }} />
        <div className="bd-chat-who">
          <h2>{theirName}</h2>
          <p>{open ? "Trade accepted" : "Trade completed"}</p>
        </div>
        <button type="button" className="bd-chat-ib" aria-label="Report this chat" onClick={() => onReport(trade)}>
          <svg className="bd-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></svg>
        </button>
      </div>

      <div className="bd-chat-deal">
        <span>Swap: your <b>{give}</b> for their <b>{get}</b></span>
        {open && <ActionButton className="bd-outline" onClick={() => onComplete(trade.id)}>Mark completed</ActionButton>}
      </div>

      <div className="chat-messages" ref={listRef} aria-live="polite">
        <p className="bd-chat-sys">Only you and {theirFirst} can see this chat. An admin can read it if either of you reports it.</p>
        {loadError && <p className="chat-note">{loadError}</p>}
        {!loadError && messages === null && <Loading label="Loading messages..." />}
        {messages !== null && messages.length === 0 && open && <p className="chat-note">Say hello and agree when to swap.</p>}
        {messages?.map((m) => {
          const mine = m.senderUid === uid;
          return (
            <div key={m.id} className={"chat-bubble" + (mine ? " mine" : "")}>
              <p>{text(m.text)}</p>
              <span>{mine ? "You" : theirFirst} · {formatDateTime(m.createdAt)}</span>
            </div>
          );
        })}
      </div>

      {sendError && <p className="chat-error" role="alert">{sendError}</p>}

      {open ? (
        <>
          <div className="bd-chat-quick">
            {QUICK.map((q) => <button type="button" key={q} onClick={() => send(q)} disabled={sending || loadError !== ""}>{q}</button>)}
          </div>
          <form className="chat-form" onSubmit={(e) => { e.preventDefault(); send(draft); }}>
            <textarea aria-label="Message" rows="1" maxLength={MAX_TRADE_MESSAGE} placeholder="Write a message"
              value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={handleKeyDown} disabled={loadError !== ""} />
            <button type="submit" aria-label="Send" disabled={sending || draft.trim() === "" || loadError !== ""}>
              {sending ? <Spinner size={18} /> : <svg className="bd-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2 11 13" /><path d="M22 2 15 22 11 13 2 9 22 2z" /></svg>}
            </button>
          </form>
        </>
      ) : (
        <p className="bd-chat-closed">This trade is completed, so the chat is read-only.</p>
      )}
    </section>
  );
}

export default TradeChat;
