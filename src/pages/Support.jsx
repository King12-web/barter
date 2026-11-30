import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ChatThread from "../components/ChatThread.jsx";
import Loading from "../components/Loading.jsx";
import { getProfile } from "../lib/db.js";
import { waitForUser } from "../lib/authHeader.js";
import { subscribeThread, threadIdFor } from "../lib/support.js";
import { suspensionState, text } from "../lib/safe.js";
import "../chat.css";

function Support() {
  useEffect(() => { document.title = "Help & Support | Campus Barter"; }, []);
  const [searchParams, setSearchParams] = useSearchParams();
  const [me, setMe] = useState(null);
  const [error, setError] = useState("");
  /* undefined = still loading, null = no conversation yet */
  const [threads, setThreads] = useState({ help: undefined, appeal: undefined });

  useEffect(() => {
    waitForUser().then(async (user) => {
      if (user === null) { setError("Sign in to contact support."); return; }
      const result = await getProfile(user.uid);
      if (!result.ok || result.data === null) { setError("Couldn't load your profile. Try again shortly."); return; }
      setMe({ uid: user.uid, ...result.data });
    });
  }, []);

  const uid = me?.uid;
  useEffect(() => {
    if (!uid) return;
    const stops = ["help", "appeal"].map((type) => subscribeThread(
      threadIdFor(uid, type),
      (thread) => setThreads((prev) => ({ ...prev, [type]: thread })),
      () => setError("Chat isn't available right now. Please try again later."),
    ));
    return () => stops.forEach((stop) => stop());
  }, [uid]);

  const suspension = suspensionState(me);
  const warned = Boolean(me?.warnedAt);
  /* Appeals open only after an admin has warned or suspended you. */
  const canAppeal = suspension !== null || warned || Boolean(threads.appeal);
  const type = searchParams.get("type") === "appeal" && canAppeal ? "appeal" : "help";
  const ready = me !== null && threads.help !== undefined && threads.appeal !== undefined;

  return (
    <div className="support-shell">
      <header className="support-head">
        <Link to="/profile" aria-label="Back to profile">
          <svg className="icon" viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
        </Link>
        <h1>Campus Barter Support</h1>
      </header>

      {error && <div className="empty"><p>{error}</p></div>}
      {!error && !ready && <Loading label="Opening support..." />}

      {!error && ready && (
        <>
          {canAppeal && (
            <div className="support-tabs">
              <button type="button" aria-pressed={type === "help"} onClick={() => setSearchParams({})}>Help</button>
              <button type="button" aria-pressed={type === "appeal"} onClick={() => setSearchParams({ type: "appeal" })}>Appeal</button>
            </div>
          )}

          {type === "appeal" && (
            <p className="support-banner">
              {suspension
                ? `About your suspension (until ${suspension.label}): ${suspension.reason || "no reason given"}`
                : warned ? `About your warning: ${text(me.warningReason, "no reason given")}` : "Your appeal conversation."}
            </p>
          )}

          <ChatThread
            key={threadIdFor(me.uid, type)}
            threadId={threadIdFor(me.uid, type)}
            thread={threads[type]}
            role="user"
            myUid={me.uid}
            ownerUid={me.uid}
            ownerName={me.name}
            type={type}
            emptyHint={type === "appeal"
              ? "Tell us your side of what happened. An admin will reply here."
              : "Ask us anything about Campus Barter. An admin will reply here."}
          />
        </>
      )}
    </div>
  );
}

export default Support;
