import { useNavigate } from "react-router-dom";
import { useSupportUnread } from "../../lib/useSupportUnread.js";
import { SwapIcon, HomeIcon, ListIcon, UserIcon, BookmarkIcon, BellIcon } from "./Icons.jsx";
import "../../board.css";
import TradeBadge from "./TradeBadge.jsx";

const NAV = [
  { key: "board", label: "Board", path: "/dashboard", Icon: HomeIcon },
  { key: "matches", label: "Matches", path: "/matches", Icon: SwapIcon },
  { key: "trades", label: "Trades", path: "/trades", Icon: ListIcon },
  { key: "profile", label: "Profile", path: "/profile", Icon: UserIcon },
];

/* The frame shared by Matches and Trades: the Board's header and
   bottom bar, and a navy band with a title. The page content goes in
   as children; dialogs and the toast go in `after`. */
function PageShell({ active, title, subtitle, uid, toast, children, after }) {
  const navigate = useNavigate();
  const supportUnread = useSupportUnread(uid);

  return (
    <div className="dash-shell bd">
      <div className="bd-page">
        <header className="bd-top">
          <div className="bd-in bd-bar">
            <div className="bd-logo">
              <span className="bd-mark"><SwapIcon /></span>
              <p className="bd-brand">Campus <span>Barter</span></p>
            </div>
            <div className="bd-nav" role="navigation" aria-label="Main">
              {NAV.map(({ key, label, path, Icon }) => (
                <button key={key} type="button" className={key === active ? "on" : ""} aria-current={key === active ? "page" : undefined} onClick={() => navigate(path)}>
                  <Icon />{label}{key === "trades" && <TradeBadge />}
                </button>
              ))}
            </div>
            <div className="bd-icons">
              <button type="button" className="bd-ib" aria-label="Saved listings" onClick={() => navigate("/saved")}><BookmarkIcon /></button>
              <button type="button" className="bd-ib" aria-label={supportUnread ? "Notifications, new reply from support" : "Notifications"} onClick={() => navigate("/notifications")}>
                {supportUnread && <i></i>}
                <BellIcon />
              </button>
            </div>
          </div>
        </header>

        <div className="bd-band bd-band-slim">
          <svg className="bd-band-curve" viewBox="0 0 520 320" aria-hidden="true">
            <path d="M10 200 Q130 40 260 120 T510 90" /><path d="M10 255 Q150 100 280 175 T515 150" /><path d="M10 310 Q170 160 300 230 T520 210" />
          </svg>
          <div className="bd-in bd-hello">
            <div>
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>
        </div>

        <main className="bd-in bd-main">{children}</main>

        <div className="bd-dock" role="navigation" aria-label="Sections">
          {NAV.map(({ key, label, path, Icon }) => (
            <button key={key} type="button" className={key === active ? "on" : ""} aria-current={key === active ? "page" : undefined} onClick={() => navigate(path)}>
              <Icon />{label}{key === "trades" && <TradeBadge />}
            </button>
          ))}
        </div>

        {toast && <div className="bd-toast" role="status">{toast}</div>}
        {after}
      </div>
    </div>
  );
}

export default PageShell;
