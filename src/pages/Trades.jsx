import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import AppNav from "../components/AppNav.jsx";
import {
  getMyTrades, acceptTrade, declineTrade, completeTrade, rateTrade, recalcMyRating, getTradeContact,
} from "../lib/trades.js";
import { isEmailVerified } from "../lib/auth.js";
import VerifyEmailModal from "../components/VerifyEmailModal.jsx";
import SuspendedModal from "../components/SuspendedModal.jsx";
import { getMySuspension } from "../lib/suspension.js";
import ReportModal from "../components/ReportModal.jsx";
import Loading from "../components/Loading.jsx";
import ActionButton from "../components/ActionButton.jsx";
import Spinner from "../components/Spinner.jsx";

function initials(name) {
  const parts = name.trim().split(" ");
  const first = parts[0].charAt(0);
  const second = parts.length > 1 ? parts[1].charAt(0) : "";
  return (first + second).toUpperCase();
}

function myRole(trade, uid) {
  return trade.proposerUid === uid ? "proposer" : "receiver";
}

/* Takes the WhatsApp number as a plain argument now, instead of
   reading it off the trade document — that number comes from
   getTradeContact() (server/routes/tradeContact.js), fetched only
   once a trade is actually accepted, never stored on the trade
   document itself anymore. */
function whatsappLink(trade, role, contactWhatsapp) {
  const theirName = role === "proposer" ? trade.receiverName : trade.proposerName;
  const mySkill = role === "proposer" ? trade.offeredSkill : trade.requestedSkill;
  const theirSkill = role === "proposer" ? trade.requestedSkill : trade.offeredSkill;
  const message = `Hi ${theirName}! Campus Barter match: my ${mySkill} for your ${theirSkill}. When works for you?`;

  let digits = contactWhatsapp.replace(/\D/g, "");
  if (digits.charAt(0) === "0") digits = "234" + digits.slice(1);
  return "https://wa.me/" + digits + "?text=" + encodeURIComponent(message);
}

function StarRow({ tradeId, selected, onPick }) {
  return (
    <div className="rating-row">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i} type="button"
          className={"star-btn" + (i <= selected ? " on" : "")}
          onClick={() => onPick(tradeId, i)}
          aria-label={i + " stars"}
        >
          <svg viewBox="0 0 24 24" fill="currentColor" stroke="none">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        </button>
      ))}
    </div>
  );
}

function TradeCard({ trade, uid, contact, onRetryContact, onAccept, onDecline, onComplete, onRate, pendingStar, onPickStar, onReport }) {
  const role = myRole(trade, uid);
  const theirName = role === "proposer" ? trade.receiverName : trade.proposerName;
  const theirPhoto = role === "proposer" ? trade.receiverPhoto : trade.proposerPhoto;
  const mySkill = role === "proposer" ? trade.offeredSkill : trade.requestedSkill;
  const theirSkill = role === "proposer" ? trade.requestedSkill : trade.offeredSkill;
  const iAmReceiver = role === "receiver";
  const statusLabel = trade.status.charAt(0).toUpperCase() + trade.status.slice(1);

  const myRatingField = role === "proposer" ? "proposerRating" : "receiverRating";
  const alreadyRated = trade[myRatingField] !== null && trade[myRatingField] !== undefined;

  return (
    <div className="card">
      <div className="trade-top">
        <div className="trade-avatar" style={{ overflow: "hidden" }}>
          {theirPhoto ? <img src={theirPhoto} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initials(theirName)}
        </div>
        <div>
          <p className="trade-name">{theirName}</p>
          <p className="trade-sub">{role === "proposer" ? "You proposed" : "They proposed"}</p>
        </div>
        <span className={"status st-" + trade.status}>{statusLabel}</span>
      </div>

      <div className="skill-row">
        <div className="skill-col o"><p className="lbl">YOU GIVE</p><p className="val">{mySkill}</p></div>
        <div className="skill-col n"><p className="lbl">YOU GET</p><p className="val">{theirSkill}</p></div>
      </div>

      {trade.terms && <p className="terms">{trade.terms}</p>}

      {trade.status === "pending" && (
        iAmReceiver ? (
          <div className="btn-row">
            <ActionButton className="btn btn-green" onClick={() => onAccept(trade.id)}>Accept</ActionButton>
            <ActionButton className="btn btn-danger-outline" onClick={() => onDecline(trade.id)}>Decline</ActionButton>
          </div>
        ) : (
          <p className="trade-sub" style={{ textAlign: "center", marginTop: "4px" }}>Waiting for {theirName} to respond.</p>
        )
      )}

      {trade.status === "accepted" && (
        <>
          {contact === undefined && (
            <p className="trade-sub" role="status" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}><Spinner /> Loading contact details...</p>
          )}
          {contact !== undefined && !contact?.whatsapp && (
            <>
              <p className="trade-sub" style={{ textAlign: "center" }}>Contact details aren't available right now.</p>
              <button className="btn btn-outline" onClick={() => onRetryContact(trade.id)}>Try again</button>
            </>
          )}
          {contact?.whatsapp && (
            <a className="btn btn-green" href={whatsappLink(trade, role, contact.whatsapp)} target="_blank" rel="noopener noreferrer">
              <svg className="icon sm" viewBox="0 0 24 24"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" /></svg>
              Chat on WhatsApp
            </a>
          )}
          <ActionButton className="btn btn-outline" onClick={() => onComplete(trade.id)}>Mark completed</ActionButton>
          <button
            onClick={() => onReport(trade)}
            style={{ display: "block", width: "100%", background: "none", border: "none", color: "var(--muted)", fontSize: "11.5px", textDecoration: "underline", padding: "8px 0 0", cursor: "pointer", textAlign: "center" }}
          >
            Report an issue with this trade
          </button>
        </>
      )}

      {trade.status === "completed" && (
        alreadyRated ? (
          <p className="rated-note">You rated this trade {trade[myRatingField]} / 5</p>
        ) : (
          <>
            <p className="rated-note">How was the swap with {theirName}?</p>
            <StarRow tradeId={trade.id} selected={pendingStar || 0} onPick={onPickStar} />
            <ActionButton className="btn btn-navy" onClick={() => onRate(trade.id, role)}>Submit rating</ActionButton>
          </>
        )
      )}
    </div>
  );
}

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

  return (
    <div className="dash-shell trades-page">
      <div className="app">
        <header className="topbar">
          <div className="topbar-inner">
            <Link to="/dashboard" aria-label="Back to board">
              <svg className="icon" viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
            </Link>
            <p className="title">My trades</p>
          </div>
        </header>
        <AppNav active="trades" />
        <div className="page-spacer"></div>

        <div className="body">
          {checked && currentUser === null && (
            <div className="empty"><p>Sign in to see your trades.</p></div>
          )}

          {currentUser !== null && (
            <>
              <div className="tabs">
                <div className={"tab" + (tab === "active" ? " active" : "")} onClick={() => setTab("active")}>Active</div>
                <div className={"tab" + (tab === "completed" ? " active" : "")} onClick={() => setTab("completed")}>Completed</div>
              </div>

              {tradesLoading ? (
                <Loading label="Loading your trades..." />
              ) : filtered.length === 0 ? (
                <div className="empty">
                  <svg className="icon" viewBox="0 0 24 24"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>
                  <p>{tab === "active" ? "No active trades. Propose a swap from the board to get started." : "No completed trades yet."}</p>
                </div>
              ) : (
                filtered.map((t) => (
                  <TradeCard
                    key={t.id} trade={t} uid={currentUser.uid}
                    contact={contacts[t.id]}
                    onRetryContact={retryContact}
                    onAccept={handleAccept} onDecline={handleDecline} onComplete={handleComplete}
                    onRate={handleRate} pendingStar={pendingStars[t.id]} onPickStar={handlePickStar}
                    onReport={(trade) => setReportTarget(trade)}
                  />
                ))
              )}
            </>
          )}
        </div>

        {toast && <div className="toast-trades show">{toast}</div>}
      </div>

      <SuspendedModal suspension={suspension} onClose={() => setSuspension(null)} />

      <VerifyEmailModal
        open={verifyPromptOpen}
        currentUser={currentUser}
        onClose={() => setVerifyPromptOpen(false)}
      />

      <ReportModal
        open={reportTarget !== null}
        trade={reportTarget}
        reporterUid={currentUser !== null ? currentUser.uid : null}
        onClose={() => setReportTarget(null)}
      />
    </div>
  );
}

export default Trades;