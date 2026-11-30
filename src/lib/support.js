import {
  collection, doc, query, orderBy, onSnapshot, writeBatch, updateDoc, serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase.js";
import { waitForUser } from "./authHeader.js";

/* ============================================================
   Support chat between one student and the admins.

   supportThreads/{uid}_{help|appeal}     one conversation per
     .../messages/{messageId}             type, per student

   A message and its thread summary are always written together;
   the Firestore rules refuse one without the other.
   ============================================================ */
export const MAX_MESSAGE = 2000;

export function threadIdFor(uid, type) {
  return uid + "_" + type;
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

export function subscribeThread(threadId, onData, onError) {
  return listen(() => onSnapshot(
    doc(db, "supportThreads", threadId),
    (snap) => onData(snap.exists() ? { id: snap.id, ...snap.data({ serverTimestamps: "estimate" }) } : null),
    onError,
  ), onError);
}

export function subscribeThreads(onData, onError) {
  return listen(() => onSnapshot(
    query(collection(db, "supportThreads"), orderBy("lastMessageAt", "desc")),
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }))),
    onError,
  ), onError);
}

export function subscribeMessages(threadId, onData, onError) {
  return listen(() => onSnapshot(
    query(collection(db, "supportThreads", threadId, "messages"), orderBy("createdAt", "asc")),
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }))),
    onError,
  ), onError);
}

export async function sendMessage({ threadId, exists, role, myUid, ownerUid, ownerName, type, body }) {
  const threadRef = doc(db, "supportThreads", threadId);
  const summary = {
    lastMessage: body.slice(0, 120),
    lastMessageAt: serverTimestamp(),
    lastSenderRole: role,
    userUnread: role === "admin",
    adminUnread: role === "user",
  };

  try {
    const batch = writeBatch(db);
    if (exists) {
      /* A student writing again reopens a resolved conversation. */
      batch.update(threadRef, role === "user" ? { ...summary, status: "open" } : summary);
    } else {
      batch.set(threadRef, {
        ...summary, userUid: ownerUid, userName: ownerName, type, status: "open", createdAt: serverTimestamp(),
      });
    }
    batch.set(doc(collection(db, "supportThreads", threadId, "messages")), {
      senderUid: myUid, senderRole: role, text: body, createdAt: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true };
  } catch (error) {
    console.error("Sending a support message failed:", error);
    return { ok: false, message: "Couldn't send that message. Wait a moment and try again." };
  }
}

export async function markThreadRead(threadId, role) {
  try {
    await updateDoc(doc(db, "supportThreads", threadId), role === "admin" ? { adminUnread: false } : { userUnread: false });
  } catch (error) {
    console.error("Marking a conversation read failed:", error);
  }
}

export async function setThreadStatus(threadId, status) {
  try {
    await updateDoc(doc(db, "supportThreads", threadId), { status });
    return { ok: true };
  } catch (error) {
    console.error("Updating a conversation failed:", error);
    return { ok: false, message: "Couldn't update that conversation." };
  }
}
