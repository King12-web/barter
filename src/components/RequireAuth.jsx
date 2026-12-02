import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { waitForUser } from "../lib/authHeader.js";

/* ============================================================
   Wraps a page that has NOTHING to show a signed-out visitor.
   Redirecting straight to /signin is better than a dead-end page.

   Two checks: the saved profile on this device (instant, so the
   page never flashes), and the real Firebase session. If the
   session has ended (expired, revoked, account removed) the saved
   profile is stale, so it is cleared and the visitor is sent to
   sign in instead of seeing pages that silently fail to load.

   Dashboard deliberately does NOT use this wrapper: guest browsing
   of the board is a designed feature.

   This is a UX convenience, not real security. The unbypassable
   protection is Firestore's security rules.
   ============================================================ */
function RequireAuth({ children }) {
  const stored = localStorage.getItem("currentUser");
  const [sessionEnded, setSessionEnded] = useState(false);

  useEffect(() => {
    if (stored === null) return undefined;
    let cancelled = false;
    waitForUser().then((user) => {
      if (cancelled || user !== null) return;
      localStorage.removeItem("currentUser");
      setSessionEnded(true);
    });
    return () => { cancelled = true; };
  }, [stored]);

  if (stored === null || sessionEnded) {
    return <Navigate to="/signin" replace />;
  }
  return children;
}

export default RequireAuth;
