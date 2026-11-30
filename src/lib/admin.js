import {
  collection, doc, getDocs, writeBatch, serverTimestamp, Timestamp, deleteField,
} from "firebase/firestore";
import { db } from "../firebase.js";

/* ============================================================
   Admin-only reads and actions. The Firestore rules enforce who
   may do each of these; hiding the pages is not the protection.

   Every action is one batch, so the account change, the student's
   notification and the report updates all happen or none do.
   ============================================================ */
const DAY = 24 * 60 * 60 * 1000;

export async function getAllTrades() {
  try {
    const snap = await getDocs(collection(db, "trades"));
    return { ok: true, data: snap.docs.map((d) => ({ id: d.id, ...d.data() })) };
  } catch (error) {
    console.error("Loading trades failed:", error);
    return { ok: false, data: [] };
  }
}

function resolveReports(batch, reportIds, action) {
  reportIds.forEach((id) => {
    batch.update(doc(db, "reports", id), { status: "reviewed", action, resolvedAt: serverTimestamp() });
  });
}

function notify(batch, uid, message) {
  batch.set(doc(collection(db, "activity")), { uid, message, createdAt: serverTimestamp() });
}

async function commit(build, failure) {
  try {
    const batch = writeBatch(db);
    build(batch);
    await batch.commit();
    return { ok: true };
  } catch (error) {
    console.error(failure, error);
    return { ok: false, message: failure };
  }
}

export function warnUser(uid, reason, reportIds = []) {
  return commit((batch) => {
    batch.update(doc(db, "profiles", uid), { warnedAt: serverTimestamp(), warningReason: reason });
    notify(batch, uid, `You've received a warning: "${reason}". If you think this is a mistake, you can appeal under Help & support.`);
    resolveReports(batch, reportIds, "warned");
  }, "Couldn't send that warning.");
}

/* days = null means until further notice. */
export function suspendUser(uid, days, reason, reportIds = []) {
  const until = days === null
    ? Timestamp.fromDate(new Date(Date.UTC(9999, 11, 31)))
    : Timestamp.fromMillis(Date.now() + days * DAY);
  const length = days === null ? "until further notice" : days === 1 ? "for 1 day" : `for ${days} days`;

  return commit((batch) => {
    batch.update(doc(db, "profiles", uid), { suspendedUntil: until, suspensionReason: reason });
    notify(batch, uid, `Your account has been suspended ${length}: "${reason}". You can't propose or accept trades while suspended. You can appeal under Help & support.`);
    resolveReports(batch, reportIds, "suspended");
  }, "Couldn't suspend this account.");
}

export function liftSuspension(uid) {
  return commit((batch) => {
    batch.update(doc(db, "profiles", uid), { suspendedUntil: deleteField(), suspensionReason: deleteField() });
    notify(batch, uid, "Your suspension has been lifted. You can propose and accept trades again.");
  }, "Couldn't lift the suspension.");
}

export function dismissReports(reportIds) {
  return commit((batch) => resolveReports(batch, reportIds, "dismissed"), "Couldn't dismiss that report.");
}
