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
import Brand from "../../components/Brand.jsx";

/* `short` and `icon` are used by the bottom tab bar on phones. */
const LINKS = [
  { to: "/admin", label: "Overview", short: "Overview", end: true,
    icon: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></> },
  { to: "/admin/users", label: "Users", short: "Users",
    icon: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></> },
  { to: "/admin/reports", label: "Reports", short: "Reports", badge: "reports",
    icon: <><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></> },
  { to: "/admin/support", label: "Support inbox", short: "Support", badge: "support",
    icon: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /> },
  { to: "/admin/suggestions", label: "Suggestions", short: "Ideas",
    icon: <><path d="M9 18h6" /><path d="M10 22h4" /><path d="M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2z" /></> },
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
      <header className="admin-topbar">
        <p className="admin-brand"><Brand /><small>ADMIN</small></p>
        <Link to="/dashboard">Back to board</Link>
      </header>

      <nav className="admin-nav" aria-label="Admin">
        <p className="admin-brand"><Brand /><small>ADMIN</small></p>
        {LINKS.map((link) => (
          <NavLink key={link.to} to={link.to} end={link.end} aria-label={link.label}>
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">{link.icon}</svg>
            <span className="admin-label">{link.label}</span>
            <span className="admin-short">{link.short}</span>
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
