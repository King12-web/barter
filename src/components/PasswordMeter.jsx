import "../password.css";

/* A live strength bar and checklist. The rules come from
   lib/password.js, so every screen that sets a password agrees. */
function PasswordMeter({ result }) {
  return (
    <div className="pw-meter" aria-live="polite">
      <div className="pw-bar" role="img" aria-label={result.label ? "Password strength: " + result.label : "Password strength"}>
        {[1, 2, 3, 4].map((n) => <span key={n} className={n <= result.level ? "on l" + result.level : ""}></span>)}
        <b className={"l" + result.level}>{result.label}</b>
      </div>
      <ul className="pw-rules">
        {result.rules.map((rule) => (
          <li key={rule.key} className={rule.ok ? "ok" : ""}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {rule.ok ? <polyline points="20 6 9 17 4 12" /> : <circle cx="12" cy="12" r="4" />}
            </svg>
            <span>{rule.label}</span>
            <i className="pw-sr">{rule.ok ? " (done)" : " (not yet)"}</i>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default PasswordMeter;
