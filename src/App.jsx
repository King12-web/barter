import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop.jsx";
import RequireAuth from "./components/RequireAuth.jsx";
import Spinner from "./components/Spinner.jsx";

const Landing = lazy(() => import("./pages/Landing.jsx"));
const Join = lazy(() => import("./pages/Join.jsx"));
const SignIn = lazy(() => import("./pages/SignIn.jsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const Matches = lazy(() => import("./pages/Matches.jsx"));
const Trades = lazy(() => import("./pages/Trades.jsx"));
const Profile = lazy(() => import("./pages/Profile.jsx"));
const Notifications = lazy(() => import("./pages/Notifications.jsx"));
const AuthAction = lazy(() => import("./pages/AuthAction.jsx"));
const Terms = lazy(() => import("./pages/Terms.jsx"));
const Privacy = lazy(() => import("./pages/Privacy.jsx"));
const Support = lazy(() => import("./pages/Support.jsx"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout.jsx"));
const AdminOverview = lazy(() => import("./pages/admin/Overview.jsx"));
const AdminUsers = lazy(() => import("./pages/admin/Users.jsx"));
const AdminReports = lazy(() => import("./pages/admin/Reports.jsx"));
const AdminInbox = lazy(() => import("./pages/admin/Inbox.jsx"));
const AdminSuggestions = lazy(() => import("./pages/admin/Suggestions.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));
const Saved = lazy(() => import("./pages/Saved.jsx"));

function PageLoading() {
  return (
    <div role="status" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", gap: "12px", alignItems: "center", justifyContent: "center", background: "var(--soft)" }}>
      <Spinner size={34} color="var(--blue)" />
      <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: "14px", fontWeight: 700, color: "var(--navy)" }}>
        Loading...
      </p>
    </div>
  );
}

function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/join" element={<Join />} />
          <Route path="/signin" element={<SignIn />} />

          {/* Dashboard is intentionally NOT wrapped in RequireAuth —
              guest browsing of the board is a designed feature. */}
          <Route path="/dashboard" element={<Dashboard />} />

          {/* These have nothing meaningful for a signed-out visitor —
              redirect straight to sign in instead of a dead-end page. */}
          <Route path="/matches" element={<RequireAuth><Matches /></RequireAuth>} />
          <Route path="/saved" element={<RequireAuth><Saved /></RequireAuth>} />
          <Route path="/trades" element={<RequireAuth><Trades /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
          <Route path="/notifications" element={<RequireAuth><Notifications /></RequireAuth>} />
          <Route path="/support" element={<RequireAuth><Support /></RequireAuth>} />

          {/* Admin area. AdminLayout checks isAdmin; the real protection
              is in the Firestore rules. */}
          <Route path="/admin" element={<RequireAuth><AdminLayout /></RequireAuth>}>
            <Route index element={<AdminOverview />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="support" element={<AdminInbox />} />
            <Route path="suggestions" element={<AdminSuggestions />} />
          </Route>

          <Route path="/auth-action" element={<AuthAction />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default App;