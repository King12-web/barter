import { useState, useEffect, useCallback, useRef } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import Loading from "../../components/Loading.jsx";
import { getProfile, getAllProfiles } from "../../lib/db.js";
import { getAllReports } from "../../lib/reports.js";
import { getAllTrades } from "../../lib/admin.js";
import { subscribeThreads } from "../../lib/support.js";
import { waitForUser } from "../../lib/authHeader.js";
import { text } from "../../lib/safe.js";
import "../../admin.css";

const LINKS = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/reports", label: "Reports", badge: "reports" },
  { to: "/admin/support", label: "Support inbox", badge: "support" },
  { to: "/admin/suggestions", label: "Suggestions" },
];

/* Loads the admin data once and shares it with every admin page. */
function AdminLayout() {
  useEffect(() => { document.title = "Admin | Campus Barter"; }, []);

  const [admin, setAdmin] = useState(undefined); // undefined = checking
  const [data, setData] = useState(null);
  const [threads, setThreads] = useState([]);
  const [threadsError, setThreadsError] = useState("");
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  useEffect(() => {
    waitForUser().then(async (user) => {
      if (user === null) { setAdmin(null); return; }
      const result = await getProfile(user.uid);
      setAdmin(result.ok && result.data?.isAdmin === true ? { uid: user.uid, ...result.data } : null);
    });
  }, []);

  const reload = useCallback(async () => {
    const [people, reports, trades] = await Promise.all([getAllProfiles(), getAllReports(), getAllTrades()]);
    const profiles = people.ok ? people.data : [];
    const byUid = new Map(profiles.map((p) => [p.uid, p]));
    setData({
      profiles,
      reports: reports.ok ? reports.data : [],
      trades: trades.data,
      nameOf: (uid) => text(byUid.get(uid)?.name, "Unknown student"),
      profileOf: (uid) => byUid.get(uid) ?? null,
      failed: !people.ok || !reports.ok || !trades.ok,
    });
  }, []);

  const isAdmin = Boolean(admin);
  useEffect(() => {
    if (!isAdmin) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
    return subscribeThreads(setThreads, () => setThreadsError("The support inbox couldn't be loaded. Check that the latest Firestore rules are published."));
  }, [isAdmin, reload]);

  function showToast(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3000);
  }

  /* Runs an admin action, reports the outcome, refreshes the data. */
  async function act(action, success) {
    const result = await action();
    showToast(result.ok ? success : result.message);
    if (result.ok) await reload();
    return result.ok;
  }

  if (admin === undefined) return <div className="admin-gate"><Loading label="Checking access..." /></div>;
  if (admin === null) {
    return (
      <div className="admin-gate">
        <div className="empty">
          <p>You don't have access to this page.</p>
          <p><Link to="/dashboard">Back to the board</Link></p>
        </div>
      </div>
    );
  }

  const badges = {
    reports: data?.reports.filter((r) => r.status === "open").length ?? 0,
    support: threads.filter((t) => t.adminUnread).length,
  };

  return (
    <div className="admin">
      <nav className="admin-nav" aria-label="Admin">
        <p className="admin-brand">Campus <span>Barter</span><small>ADMIN</small></p>
        {LINKS.map((link) => (
          <NavLink key={link.to} to={link.to} end={link.end}>
            {link.label}
            {link.badge && badges[link.badge] > 0 && <b>{badges[link.badge]}</b>}
          </NavLink>
        ))}
        <Link className="admin-back" to="/dashboard">Back to the board</Link>
      </nav>

      <main className="admin-main">
        {data === null ? <Loading label="Loading admin data..." /> : (
          <>
            {data.failed && <p className="admin-warning">Some data couldn't be loaded. Check that the latest Firestore rules are published.</p>}
            <Outlet context={{ ...data, admin, threads, threadsError, reload, act, showToast }} />
          </>
        )}
      </main>

      {toast && <div className="admin-toast" role="status">{toast}</div>}
    </div>
  );
}

export default AdminLayout;
