import { useCallback, useSyncExternalStore } from "react";
import {
  collection, doc, query, where, orderBy, onSnapshot, writeBatch, updateDoc, serverTimestamp, increment,
} from "firebase/firestore";
import { db } from "../firebase.js";
import { waitForUser } from "./authHeader.js";

/* ============================================================
   Chat between the two students on one accepted trade.

   tradeChats/{tradeId}                 summary and unread counts
     .../messages/{messageId}

   A message and its summary are always written together; the
   Firestore rules refuse one without the other, and refuse both
   unless the trade is accepted and the sender is on it.
   ============================================================ */
export const MAX_TRADE_MESSAGE = 1000;

export function unreadFieldFor(trade, uid) {
  return trade.proposerUid === uid ? "proposerUnread" : "receiverUnread";
}

/* Attaching a listener before Firebase has restored the session
   would be refused, so wait for it first. Returns a stop function. */
function listen(attach, onError) {
  let stop = null;
  let cancelled = false;
  waitForUser().then((user) => {
    if (cancelled) return;
    if (user === null) { onError(new Error("Not signed in")); return; }
    stop = attach();
  });
  return () => {
    cancelled = true;
    if (stop) stop();
  };
}

export function subscribeChat(tradeId, onData, onError) {
  return listen(() => onSnapshot(
    doc(db, "tradeChats", tradeId),
    (snap) => onData(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    onError,
  ), onError);
}

export function subscribeChatMessages(tradeId, onData, onError) {
  return listen(() => onSnapshot(
    query(collection(db, "tradeChats", tradeId, "messages"), orderBy("createdAt", "asc")),
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }))),
    onError,
  ), onError);
}

export async function sendTradeMessage({ trade, myUid, exists, body }) {
  const chatRef = doc(db, "tradeChats", trade.id);
  const mine = unreadFieldFor(trade, myUid);
  const theirs = mine === "proposerUnread" ? "receiverUnread" : "proposerUnread";
  const summary = { lastMessage: body.slice(0, 120), lastMessageAt: serverTimestamp(), lastSenderUid: myUid };

  try {
    const batch = writeBatch(db);
    if (exists) {
      batch.update(chatRef, { ...summary, [mine]: 0, [theirs]: increment(1) });
    } else {
      batch.set(chatRef, {
        ...summary, proposerUid: trade.proposerUid, receiverUid: trade.receiverUid,
        [mine]: 0, [theirs]: 1, reported: false,
      });
    }
    batch.set(doc(collection(db, "tradeChats", trade.id, "messages")), {
      senderUid: myUid, text: body, createdAt: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true };
  } catch (error) {
    console.error("Sending a message failed:", error);
    return { ok: false, message: "Couldn't send that message. Wait a moment and try again." };
  }
}

export async function markChatRead(trade, uid) {
  try {
    await updateDoc(doc(db, "tradeChats", trade.id), { [unreadFieldFor(trade, uid)]: 0 });
  } catch (error) {
    console.error("Marking a chat read failed:", error);
  }
}

/* Lets admins read this conversation. Called when either student
   reports the trade; there is nothing to mark if nobody wrote yet. */
export async function markChatReported(tradeId) {
  try {
    await updateDoc(doc(db, "tradeChats", tradeId), { reported: true });
  } catch (error) {
    console.warn("No chat to attach to the report:", error.code || error.message);
  }
}

/* ---- every chat I'm part of, shared by all badges on a page ---- */
const EMPTY = {};
let chats = EMPTY;
let owner = null;
let stops = [];
const subscribers = new Set();

function publish(next) {
  chats = next;
  subscribers.forEach((fn) => fn());
}

function stopAll() {
  stops.forEach((stop) => stop());
  stops = [];
  owner = null;
  chats = EMPTY;
}

function startFor(uid) {
  if (owner === uid) return;
  stopAll();
  owner = uid;
  stops = ["proposerUid", "receiverUid"].map((field) => listen(() => onSnapshot(
    query(collection(db, "tradeChats"), where(field, "==", uid)),
    (snap) => {
      const next = { ...chats };
      snap.docs.forEach((d) => { next[d.id] = { id: d.id, ...d.data() }; });
      publish(next);
    },
    () => {},
  ), () => {}));
}

/* { tradeId: chat } for the signed-in student; empty if unavailable. */
export function useMyChats(uid) {
  const subscribe = useCallback((onChange) => {
    if (!uid) return () => {};
    subscribers.add(onChange);
    startFor(uid);
    return () => {
      subscribers.delete(onChange);
      if (subscribers.size === 0) stopAll();
    };
  }, [uid]);
  return useSyncExternalStore(subscribe, () => (uid && owner === uid ? chats : EMPTY));
}

export function unreadFor(chat, uid) {
  if (!chat) return 0;
  const count = chat.proposerUid === uid ? chat.proposerUnread : chat.receiverUnread;
  return Number.isInteger(count) && count > 0 ? count : 0;
}
