import { useState } from "react";
import Spinner from "./Spinner.jsx";

/* A button that shows a spinner and ignores further taps while it
   is working.

   - If onClick returns a promise, the button tracks it by itself.
   - If the page already holds the loading state, pass it as `busy`.
   - `busyText` optionally replaces the label while working. */
function ActionButton({ onClick, busy = false, busyText, disabled = false, className, style, children, ...rest }) {
  const [running, setRunning] = useState(false);
  const working = busy || running;

  async function handleClick(event) {
    setRunning(true);
    try {
      await onClick(event);
    } finally {
      setRunning(false);
    }
  }

  return (
    <button
      type="button"
      {...rest}
      className={className}
      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", ...style }}
      onClick={handleClick}
      disabled={working || disabled}
      aria-busy={working}
    >
      {working && <Spinner />}
      {working && busyText ? busyText : children}
    </button>
  );
}

export default ActionButton;
