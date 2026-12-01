import { Link } from "react-router-dom";
import "../auth.css";

/* The shared frame for Sign in and Join: a navy brand panel on the
   left (a compact header on phones) and the form on the right. */
export function AuthShell({ alt, pitch, panelExtra, safe = true, children }) {
  return (
    <div className="au">
      <div className="au-shell">
        <section className="au-panel">
          <svg className="au-lines" viewBox="0 0 520 320" aria-hidden="true"><path d="M10 200 Q130 40 260 120 T510 90" /><path d="M10 255 Q150 100 280 175 T515 150" /><path d="M10 310 Q170 160 300 230 T520 210" /></svg>
          <Link className="au-logo" to="/" aria-label="Campus Barter home">
            <span className="au-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></svg></span>
            <span className="au-brand">Campus <span>Barter</span></span>
          </Link>
          <div className="au-pitch">
            {pitch}
            {panelExtra}
          </div>
          {safe && (
            <p className="au-safe">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
              <span>Your WhatsApp number stays private until you and another student both accept a trade.</span>
            </p>
          )}
        </section>

        <section className="au-side">
          <p className="au-alt">{alt}</p>
          <div className="au-formwrap">{children}</div>
        </section>
      </div>
    </div>
  );
}

export const EyeIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>;
export const LockIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>;
export const MailIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" /><polyline points="22 6 12 13 2 6" /></svg>;
