import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import PageShell from "../components/board/PageShell.jsx";
import TradeCard from "../components/board/TradeCard.jsx";
import {
  getMyTrades, acceptTrade, declineTrade, completeTrade, rateTrade, recalcMyRating, getTradeContact,
} from "../lib/trades.js";
import { isEmailVerified } from "../lib/auth.js";
import VerifyEmailModal from "../components/VerifyEmailModal.jsx";
import SuspendedModal from "../components/SuspendedModal.jsx";
import { getMySuspension } from "../lib/suspension.js";
import ReportModal from "../components/ReportModal.jsx";
import Loading from "../components/Loading.jsx";

function Trades() {
  useEffect(() => { document.title = "My Trades | Campus Barter"; }, []);
  const [currentUser, setCurrentUser] = useState(null);
  const [checked, setChecked] = useState(false);
  const [allTrades, setAllTrades] = useState([]);
  const [tradesLoading, setTradesLoading] = useState(true);
  const [tab, setTab] = useState("active");
  const [pendingStars, setPendingStars] = useState({});
  const [contacts, setContacts] = useState({});
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  const [verifyPromptOpen, setVerifyPromptOpen] = useState(false);
  const [suspension, setSuspension] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem("currentUser");
    if (stored !== null) setCurrentUser(JSON.parse(stored));
    setChecked(true);
  }, []);

  function loadTrades() {
    if (currentUser === null) return;
    recalcMyRating();
    return getMyTrades(currentUser.uid).then((result) => {
      setAllTrades(result.ok ? result.data : []);
      setTradesLoading(false);
    });
  }

  useEffect(() => {
    loadTrades();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  /* Fetch the other party's contact info for every accepted trade
     we don't already have it for — once per trade, not on every
     render (the "id in contacts" check covers a null result too,
     so a trade whose contact fetch genuinely came back empty
     isn't retried forever). */
  useEffect(() => {
    const acceptedIds = allTrades.filter((t) => t.status === "accepted").map((t) => t.id);
    const missing = acceptedIds.filter((id) => !(id in contacts));
    if (missing.length === 0) return;

    missing.forEach((id) => {
      getTradeContact(id).then((contact) => {
        setContacts((prev) => ({ ...prev, [id]: contact }));
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allTrades]);

  /* Clearing the entry first puts the card back into its
     "Loading..." state while the retry is in flight. */
  function retryContact(id) {
    setContacts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    getTradeContact(id).then((contact) => {
      setContacts((prev) => ({ ...prev, [id]: contact }));
    });
  }

  function showToast(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2400);
  }

  async function handleAccept(id) {
    /* live check — same reasoning as propose: someone could have
       verified in another tab moments ago, so we check fresh
       instead of trusting stale data */
    const verified = await isEmailVerified();
    if (verified === false) {
      setVerifyPromptOpen(true);
      return;
    }

    const activeSuspension = await getMySuspension();
    if (activeSuspension !== null) {
      setSuspension(activeSuspension);
      return;
    }
    await acceptTrade(id).then((r) => { showToast(r.ok ? "Trade accepted" : r.message); return loadTrades(); });
  }

  function handleDecline(id) {
    return declineTrade(id).then((r) => { showToast(r.ok ? "Trade declined" : r.message); return loadTrades(); });
  }
  function handleComplete(id) {
    return completeTrade(id).then((r) => { showToast(r.ok ? "Marked completed. Rate your trade partner!" : r.message); return loadTrades(); });
  }
  function handlePickStar(tradeId, value) {
    setPendingStars((prev) => ({ ...prev, [tradeId]: value }));
  }
  function handleRate(tradeId, role) {
    const stars = pendingStars[tradeId];
    if (!stars) { showToast("Pick a star rating first"); return; }
    return rateTrade(tradeId, role, stars).then((r) => { showToast(r.ok ? "Thanks for rating!" : r.message); return loadTrades(); });
  }

  const filtered = allTrades.filter((t) =>
    tab === "active" ? t.status === "pending" || t.status === "accepted" : t.status === "completed" || t.status === "declined"
  );

  const activeCount = allTrades.filter((t) => t.status === "pending" || t.status === "accepted").length;
  const doneCount = allTrades.filter((t) => t.status === "completed" || t.status === "declined").length;
  const waitingOnMe = currentUser === null ? 0 : allTrades.filter((t) => t.status === "pending" && t.receiverUid === currentUser.uid).length;
  const subtitle = currentUser === null
    ? "Sign in to see your trades."
    : tradesLoading
      ? "Loading your trades..."
      : waitingOnMe > 0
        ? (waitingOnMe === 1 ? "1 proposal is waiting for your answer." : waitingOnMe + " proposals are waiting for your answer.")
        : activeCount === 0 ? "No active trades right now." : activeCount + (activeCount === 1 ? " active trade." : " active trades.");

  return (
    <PageShell
      active="trades"
      title="My trades"
      subtitle={subtitle}
      uid={currentUser ? currentUser.uid : undefined}
      toast={toast}
      after={
        <>
          <SuspendedModal suspension={suspension} onClose={() => setSuspension(null)} />
          <VerifyEmailModal open={verifyPromptOpen} currentUser={currentUser} onClose={() => setVerifyPromptOpen(false)} />
          <ReportModal
            open={reportTarget !== null}
            trade={reportTarget}
            reporterUid={currentUser !== null ? currentUser.uid : null}
            onClose={() => setReportTarget(null)}
          />
        </>
      }
    >
      {checked && currentUser === null && (
        <div className="bd-empty">
          Sign in to see your trades.<br /><br />
          <Link to="/signin" style={{ color: "var(--blue-text)", fontWeight: 700 }}>Sign in</Link>
        </div>
      )}

      {currentUser !== null && (
        <>
          <div className="bd-tools one">
            <div className="bd-chips" role="group" aria-label="Trade status">
              <button type="button" aria-pressed={tab === "active"} onClick={() => setTab("active")}>Active<b>{activeCount}</b></button>
              <button type="button" aria-pressed={tab === "completed"} onClick={() => setTab("completed")}>Completed<b>{doneCount}</b></button>
            </div>
          </div>

          {tradesLoading ? (
            <Loading label="Loading your trades..." />
          ) : filtered.length === 0 ? (
            <div className="bd-empty">
              <p>{tab === "active" ? "No active trades. Propose a swap from the board to get started." : "No completed trades yet."}</p>
            </div>
          ) : (
            <div className="bd-grid bd-trades">
              {filtered.map((t) => (
                <TradeCard
                  key={t.id} trade={t} uid={currentUser.uid}
                  contact={contacts[t.id]}
                  onRetryContact={retryContact}
                  onAccept={handleAccept} onDecline={handleDecline} onComplete={handleComplete}
                  onRate={handleRate} pendingStar={pendingStars[t.id]} onPickStar={handlePickStar}
                  onReport={(trade) => setReportTarget(trade)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </PageShell>
  );
}

export default Trades;
