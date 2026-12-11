import Avatar from "./Avatar.jsx";
import ActionButton from "../ActionButton.jsx";
import { StarIcon } from "./Icons.jsx";
import { text } from "../../lib/safe.js";

function myRole(trade, uid) {
  return trade.proposerUid === uid ? "proposer" : "receiver";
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

const ChatIcon = () => <svg className="bd-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;

function TradeCard({ trade, uid, unread = 0, hasChat, selected, onChat, onAccept, onDecline, onComplete, onRate, pendingStar, onPickStar, onReport }) {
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
    <article className={"bd-card bd-tc" + (selected ? " selected" : "")}>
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
          <button type="button" className="bd-primary" onClick={() => onChat(trade.id)}>
            <ChatIcon />{unread > 0 ? "New messages" : "Chat"}
            {unread > 0 && <span className="trade-badge">{unread > 9 ? "9+" : unread}</span>}
          </button>
          <ActionButton className="bd-outline" onClick={() => onComplete(trade.id)}>Mark completed</ActionButton>
          <button type="button" className="bd-report" onClick={() => onReport(trade)}>Report an issue with this trade</button>
        </>
      )}

      {status === "completed" && hasChat && (
        <button type="button" className="bd-outline" onClick={() => onChat(trade.id)}><ChatIcon />View chat</button>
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
