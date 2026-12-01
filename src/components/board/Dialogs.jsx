import { useEffect } from "react";
import Avatar from "./Avatar.jsx";
import ActionButton from "../ActionButton.jsx";
import { SignOutIcon } from "./Icons.jsx";

/* Closes on Escape. Phones show these as a sheet from the bottom. */
function Shade({ label, onClose, children }) {
  useEffect(() => {
    function handleKey(event) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div className="bd-shade" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="bd-sheet" role="dialog" aria-modal="true" aria-label={label}>{children}</div>
    </div>
  );
}

export function ProposeSheet({ me, target, offer, need, terms, error, sending, onOffer, onNeed, onTerms, onSend, onClose }) {
  return (
    <Shade label="Propose a swap" onClose={onClose}>
      <div className="bd-who">
        <Avatar person={target} />
        <h3>Propose a swap with {target.name.split(" ")[0]}</h3>
      </div>

      <label>YOUR SKILL
        <select value={offer} onChange={(e) => onOffer(e.target.value)}>
          {me.offers.map((skill) => <option key={skill} value={skill}>{skill}</option>)}
        </select>
      </label>
      <label>THEIR SKILL
        <select value={need} onChange={(e) => onNeed(e.target.value)}>
          {target.offers.map((skill) => <option key={skill} value={skill}>{skill}</option>)}
        </select>
      </label>
      <label>TERMS (OPTIONAL)
        <textarea rows="2" maxLength={500} placeholder="e.g. I'll redesign your CV, you fix my laptop." value={terms} onChange={(e) => onTerms(e.target.value)} />
      </label>

      {error && <p className="bd-error" role="alert">{error}</p>}
      <ActionButton className="bd-primary" busy={sending} busyText="Sending..." onClick={onSend}>Send proposal</ActionButton>
      <button type="button" className="bd-quiet" onClick={onClose}>Cancel</button>
    </Shade>
  );
}

export function SignOutSheet({ onConfirm, onClose }) {
  return (
    <Shade label="Sign out" onClose={onClose}>
      <div className="bd-confirm-icon"><SignOutIcon /></div>
      <h3 style={{ textAlign: "center" }}>Sign out?</h3>
      <p className="bd-muted" style={{ textAlign: "center" }}>You'll need to sign in again to see your matches and trades.</p>
      <ActionButton className="bd-primary" onClick={onConfirm} busyText="Signing out...">Yes, sign out</ActionButton>
      <button type="button" className="bd-quiet" onClick={onClose}>Cancel</button>
    </Shade>
  );
}
