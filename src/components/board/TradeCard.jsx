import Avatar from "./Avatar.jsx";
import ActionButton from "../ActionButton.jsx";
import Spinner from "../Spinner.jsx";
import { StarIcon } from "./Icons.jsx";
import { text } from "../../lib/safe.js";

function myRole(trade, uid) {
  return trade.proposerUid === uid ? "proposer" : "receiver";
}

/* The WhatsApp number comes from getTradeContact(), fetched only once
   a trade is accepted. It is never stored on the trade document. */
function whatsappLink(trade, role, contactWhatsapp) {
  const theirName = role === "proposer" ? trade.receiverName : trade.proposerName;
  const mySkill = role === "proposer" ? trade.offeredSkill : trade.requestedSkill;
  const theirSkill = role === "proposer" ? trade.requestedSkill : trade.offeredSkill;
  const message = `Hi ${theirName}! Campus Barter match: my ${mySkill} for your ${theirSkill}. When works for you?`;

  let digits = String(contactWhatsapp).replace(/\D/g, "");
  if (digits.charAt(0) === "0") digits = "234" + digits.slice(1);
  return "https://wa.me/" + digits + "?text=" + encodeURIComponent(message);
}

function Stars({ tradeId, selected, onPick }) {
  return (
    <div className="bd-stars" role="group" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" className={i <= selected ? "on" : ""} aria-label={i + (i === 1 ? " star" : " stars")} aria-pressed={i <= selected} onClick={() => onPick(tradeId, i)}>
          <StarIcon filled />
        </button>
      ))}
    </div>
  );
}

function TradeCard({ trade, uid, contact, onRetryContact, onAccept, onDecline, onComplete, onRate, pendingStar, onPickStar, onReport }) {
  const role = myRole(trade, uid);
  const theirName = text(role === "proposer" ? trade.receiverName : trade.proposerName, "Student");
  const theirPhoto = role === "proposer" ? trade.receiverPhoto : trade.proposerPhoto;
  const mySkill = text(role === "proposer" ? trade.offeredSkill : trade.requestedSkill);
  const theirSkill = text(role === "proposer" ? trade.requestedSkill : trade.offeredSkill);
  const iAmReceiver = role === "receiver";
  const status = text(trade.status, "pending");
  const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);

  const myRatingField = role === "proposer" ? "proposerRating" : "receiverRating";
  const alreadyRated = trade[myRatingField] !== null && trade[myRatingField] !== undefined;

  return (
    <article className="bd-card bd-tc">
      <div className="bd-who">
        <Avatar person={{ name: theirName, photoURL: theirPhoto, uid: role === "proposer" ? trade.receiverUid : trade.proposerUid }} />
        <div>
          <h3>{theirName}</h3>
          <p className="bd-meta">{role === "proposer" ? "You proposed" : "They proposed"}</p>
        </div>
        <span className={"bd-status s-" + status}>{statusLabel}</span>
      </div>

      <div className="bd-deal">
        <div className="give"><small>YOU GIVE</small><b>{mySkill}</b></div>
        <div className="get"><small>YOU GET</small><b>{theirSkill}</b></div>
      </div>

      {trade.terms && <p className="bd-terms">{trade.terms}</p>}

      {status === "pending" && (
        iAmReceiver ? (
          <div className="bd-btnrow">
            <ActionButton className="bd-green" onClick={() => onAccept(trade.id)}>Accept</ActionButton>
            <ActionButton className="bd-danger" onClick={() => onDecline(trade.id)}>Decline</ActionButton>
          </div>
        ) : (
          <p className="bd-wait">Waiting for {theirName} to respond.</p>
        )
      )}

      {status === "accepted" && (
        <>
          {contact === undefined && (
            <p className="bd-wait" role="status"><Spinner /> Loading contact details...</p>
          )}
          {contact !== undefined && !contact?.whatsapp && (
            <>
              <p className="bd-wait">Contact details aren't available right now.</p>
              <button type="button" className="bd-outline" onClick={() => onRetryContact(trade.id)}>Try again</button>
            </>
          )}
          {contact?.whatsapp && (
            <a className="bd-green" href={whatsappLink(trade, role, contact.whatsapp)} target="_blank" rel="noopener noreferrer">
              <svg className="bd-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" /></svg>
              Chat on WhatsApp
            </a>
          )}
          <ActionButton className="bd-outline" onClick={() => onComplete(trade.id)}>Mark completed</ActionButton>
          <button type="button" className="bd-report" onClick={() => onReport(trade)}>Report an issue with this trade</button>
        </>
      )}

      {status === "completed" && (
        alreadyRated ? (
          <p className="bd-wait">You rated this trade {trade[myRatingField]} / 5</p>
        ) : (
          <>
            <p className="bd-wait">How was the swap with {theirName}?</p>
            <Stars tradeId={trade.id} selected={pendingStar || 0} onPick={onPickStar} />
            <ActionButton className="bd-primary" onClick={() => onRate(trade.id, role)}>Submit rating</ActionButton>
          </>
        )
      )}
    </article>
  );
}

export default TradeCard;
