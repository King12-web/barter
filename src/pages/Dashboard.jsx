import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { signOutUser, isEmailVerified } from "../lib/auth.js";
import VerifyEmailModal from "../components/VerifyEmailModal.jsx";
import SuspendedModal from "../components/SuspendedModal.jsx";
import { getMySuspension } from "../lib/suspension.js";
import GuidelinesModal from "../components/GuidelinesModal.jsx";
import { getProfilesByInstitution, getAllProfiles } from "../lib/db.js";
import { proposeTrade, recalcMyRating } from "../lib/trades.js";
import { isMatch } from "../lib/matcher.js";
import { saveListing, unsaveListing, getSavedListingIds } from "../lib/savedListings.js";
import Loading from "../components/Loading.jsx";
import { useSupportUnread } from "../lib/useSupportUnread.js";
import { cleanPerson, personId, greetingFor } from "../lib/board.js";
import Spotlight from "../components/board/Spotlight.jsx";
import PersonCard from "../components/board/PersonCard.jsx";
import { ProposeSheet, SignOutSheet } from "../components/board/Dialogs.jsx";
import {
  SwapIcon, HomeIcon, ListIcon, UserIcon, BookmarkIcon, BellIcon, SignOutIcon,
  SearchIcon, CampusIcon, BoltIcon,
} from "../components/board/Icons.jsx";
import "../board.css";
import TradeBadge from "../components/board/TradeBadge.jsx";

const IN_PERSON = [
  "laptop repair", "phone repair", "haircut", "barbing",
  "makeup", "tailoring", "photography", "fitness coaching",
];
function isRemote(skill) {
  return IN_PERSON.includes(skill) === false;
}

const NAV = [
  { key: "board", label: "Board", path: "/dashboard", Icon: HomeIcon },
  { key: "matches", label: "Matches", path: "/matches", Icon: SwapIcon },
  { key: "trades", label: "Trades", path: "/trades", Icon: ListIcon },
  { key: "profile", label: "Profile", path: "/profile", Icon: UserIcon },
];

function Dashboard() {
  useEffect(() => { document.title = "The Board | Campus Barter"; }, []);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const showVerifyBanner = searchParams.get("verify") === "1";

  const [currentUser, setCurrentUser] = useState(null);
  const [viewInstitution, setViewInstitution] = useState(null);
  const [remoteOnly, setRemoteOnly] = useState(true);

  const [people, setPeople] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [savedIds, setSavedIds] = useState([]);
  const [filter, setFilter] = useState("all"); // all | matches | saved
  const [spotIndex, setSpotIndex] = useState(0);
  const [hour] = useState(() => new Date().getHours());

  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [verifyPromptOpen, setVerifyPromptOpen] = useState(false);
  const [suspension, setSuspension] = useState(null);
  const [guidelinesOpen, setGuidelinesOpen] = useState(false);
  const supportUnread = useSupportUnread(currentUser?.uid);

  /* ---- propose sheet state ---- */
  const [proposeTarget, setProposeTarget] = useState(null);
  const [proposeOffer, setProposeOffer] = useState("");
  const [proposeNeed, setProposeNeed] = useState("");
  const [proposeTerms, setProposeTerms] = useState("");
  const [proposeError, setProposeError] = useState("");
  const [proposeSending, setProposeSending] = useState(false);

  /* ============================================================
     On mount: read the local profile, decide the starting campus.
     ============================================================ */
  useEffect(() => {
    const stored = localStorage.getItem("currentUser");
    if (stored !== null) {
      const user = cleanPerson(JSON.parse(stored));
      setCurrentUser(user);
      setViewInstitution(user.institution);

      /* Shown once per device, first time a signed-in student lands
         on the board. Tracked in localStorage: a low-stakes nicety
         that isn't worth a database write. */
      if (localStorage.getItem("seenGuidelines") === null) {
        setGuidelinesOpen(true);
      }
    } else {
      setViewInstitution("University of Lagos");
    }
  }, []);

  /* ============================================================
     Fetch people whenever viewInstitution changes (the first load
     AND every campus switch).
     ============================================================ */
  useEffect(() => {
    if (viewInstitution === null) return; // still waiting on the mount check

    setDataLoaded(false);
    setPeople([]);
    setSpotIndex(0);

    if (currentUser !== null) {
      recalcMyRating(); // self-heal my own rating; see lib/trades.js
    }

    const fetchPromise = viewInstitution === "__ALL__"
      ? getAllProfiles()
      : getProfilesByInstitution(viewInstitution);

    fetchPromise.then((result) => {
      setDataLoaded(true);
      setPeople(result.ok ? result.data.map(cleanPerson) : []);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewInstitution]);

  /* Load this user's saved profiles once, when they're known. */
  useEffect(() => {
    if (currentUser === null) return;
    getSavedListingIds().then(setSavedIds);
  }, [currentUser]);

  function showToast(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  }

  function switchInstitution(value) {
    const away = currentUser === null || value !== currentUser.institution;
    setRemoteOnly(away);
    setViewInstitution(value); // triggers the fetch effect above
  }

  function requestSignOut() {
    setSignOutConfirmOpen(true);
  }

  async function confirmSignOut() {
    await signOutUser();
    setSignOutConfirmOpen(false);
    localStorage.removeItem("currentUser");
    navigate("/");
  }

  /* Optimistic toggle: update the UI immediately, then roll back
     only if the server call actually fails. */
  async function toggleSave(id) {
    const isSaved = savedIds.includes(id);
    setSavedIds((prev) => (isSaved ? prev.filter((x) => x !== id) : [...prev, id]));

    const result = isSaved ? await unsaveListing(id) : await saveListing(id);
    if (result.ok === false) {
      setSavedIds((prev) => (isSaved ? [...prev, id] : prev.filter((x) => x !== id)));
      showToast(result.message);
    }
  }

  /* ---- derive the visible list every render ---- */
  const viewingAll = viewInstitution === "__ALL__";
  const viewingAway = currentUser === null || viewInstitution !== currentUser.institution;

  let hiddenSkillCount = 0;
  const visible = [];
  for (const p of people) {
    if (currentUser !== null && p.uid === currentUser.uid) continue;
    if (viewingAll === false && p.institution !== viewInstitution) continue;

    if (searchTerm.trim().length > 0) {
      const term = searchTerm.trim().toLowerCase();
      const inName = p.name.toLowerCase().includes(term);
      const inSkills = p.offers.concat(p.needs).some((s) => s.includes(term));
      if (!inName && !inSkills) continue;
    }

    let shownOffers = p.offers;
    if (viewingAway && remoteOnly) {
      shownOffers = p.offers.filter(isRemote);
      hiddenSkillCount += p.offers.length - shownOffers.length;
      if (shownOffers.length === 0) continue;
    }

    visible.push({ person: p, shownOffers, match: currentUser !== null && isMatch(currentUser, p) });
  }

  /* Matches first, otherwise the original order. */
  const ordered = [...visible].sort((a, b) => Number(b.match) - Number(a.match));
  const matches = ordered.filter((v) => v.match);
  const savedCount = ordered.filter((v) => savedIds.includes(personId(v.person))).length;
  const shown = filter === "matches" ? matches
    : filter === "saved" ? ordered.filter((v) => savedIds.includes(personId(v.person)))
      : ordered;

  const spotAt = matches.length > 0 ? spotIndex % matches.length : 0;
  const spot = matches.length > 0 ? matches[spotAt].person : null;

  const peopleTitle = viewingAll
    ? "People across campuses"
    : currentUser !== null && viewInstitution === currentUser.institution
      ? "People on your campus"
      : "People at " + viewInstitution;

  const firstName = currentUser !== null ? currentUser.name.split(" ")[0] : "";
  const summary = currentUser === null
    ? "Browse the board. Join to propose a swap."
    : matches.length > 0
      ? matches.length + (matches.length === 1 ? " student can" : " students can") + " trade with you both ways."
      : "Browse the board and propose a swap.";

  const filters = currentUser === null
    ? [["all", "All", ordered.length]]
    : [["all", "All", ordered.length], ["matches", "Matches", matches.length], ["saved", "Saved", savedCount]];

  async function openProposeModal(person) {
    if (currentUser === null) {
      showToast("Join the board first to propose a trade");
      return;
    }

    /* UX-layer check — the real enforcement lives in
       firestore.rules (email_verified required to create a
       trade). This just gives a clear message instead of a
       confusing permission error. */
    const verified = await isEmailVerified();
    if (verified === false) {
      setVerifyPromptOpen(true);
      return;
    }

    const activeSuspension = await getMySuspension();
    if (activeSuspension !== null) {
      setSuspension(activeSuspension);
      return;
    }

    setProposeTarget(person);
    setProposeOffer(currentUser.offers[0] || "");
    setProposeNeed(person.offers[0] || "");
    setProposeTerms("");
    setProposeError("");
  }

  function closeProposeModal() {
    setProposeTarget(null);
  }

  async function sendProposal() {
    setProposeError("");
    if (proposeOffer === "" || proposeNeed === "") {
      setProposeError("Both skills are required to propose a trade.");
      return;
    }

    setProposeSending(true);
    const result = await proposeTrade(currentUser, proposeTarget, proposeOffer, proposeNeed, proposeTerms.trim());
    setProposeSending(false);

    if (result.ok === false) {
      setProposeError(result.message);
      return;
    }

    showToast("Proposal sent to " + proposeTarget.name + ". Check the Trades page to track it.");
    closeProposeModal();
  }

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
                <button key={key} type="button" className={key === "board" ? "on" : ""} aria-current={key === "board" ? "page" : undefined} onClick={() => navigate(path)}>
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
              {currentUser !== null && (
                <button type="button" className="bd-ib" aria-label="Sign out" onClick={requestSignOut}><SignOutIcon /></button>
              )}
            </div>
          </div>
        </header>

        <div className="bd-band">
          <svg className="bd-band-curve" viewBox="0 0 520 320" aria-hidden="true">
            <path d="M10 200 Q130 40 260 120 T510 90" /><path d="M10 255 Q150 100 280 175 T515 150" /><path d="M10 310 Q170 160 300 230 T520 210" />
          </svg>
          <div className="bd-in bd-hello">
            <div>
              <h1>{currentUser !== null ? <>{greetingFor(hour)}, <span>{firstName}</span></> : <>Welcome to the <span>Board</span></>}</h1>
              <p>{summary}</p>
            </div>
            {currentUser !== null && (
              <div className="bd-mine">
                <small>You offer</small>
                <div>{currentUser.offers.map((s) => <span key={s} className="g">{s}</span>)}</div>
                <small>You need</small>
                <div>{currentUser.needs.length === 0 ? <span className="o">nothing yet</span> : currentUser.needs.map((s) => <span key={s} className="o">{s}</span>)}</div>
                <Link to="/profile">Edit skills</Link>
              </div>
            )}
          </div>
        </div>

        <main className="bd-in bd-main">
          <div className="bd-tools">
            <label className="bd-field">
              <SearchIcon />
              <input type="search" aria-label="Search skills or people" placeholder="Search skills or people" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </label>
            <label className="bd-field">
              <CampusIcon />
              <select aria-label="Campus" value={viewInstitution || ""} onChange={(e) => switchInstitution(e.target.value)}>
                {currentUser !== null && <option value={currentUser.institution}>{currentUser.institution}</option>}
                <option value="__ALL__">All campuses (wider search)</option>
                {viewInstitution !== null && viewInstitution !== "__ALL__" && (currentUser === null || viewInstitution !== currentUser.institution) && (
                  <option value={viewInstitution}>{viewInstitution}</option>
                )}
              </select>
            </label>
          </div>

          {currentUser === null && (
            <div className="bd-notice">
              You are browsing as a guest. <Link to="/join">Join the board</Link> to propose swaps, or <Link to="/signin">sign in</Link> if you already have.
            </div>
          )}

          {showVerifyBanner && (
            <div className="bd-notice">
              Verify your email to unlock proposing and accepting trades. Check your inbox (and spam) for the link.
            </div>
          )}

          {!dataLoaded && <Loading label="Fetching students from your campus..." />}

          {dataLoaded && spot && (
            <>
              <h2 className="bd-h2"><BoltIcon />New match for you</h2>
              <Spotlight
                me={currentUser}
                person={spot}
                showCampus={viewingAway}
                saved={savedIds.includes(personId(spot))}
                index={spotAt}
                total={matches.length}
                onSave={() => toggleSave(personId(spot))}
                onPropose={() => openProposeModal(spot)}
                onPrev={() => setSpotIndex(spotAt - 1 + matches.length)}
                onNext={() => setSpotIndex(spotAt + 1)}
              />
            </>
          )}

          {dataLoaded && (
            <>
              <div className="bd-sec">
                <h2 className="bd-h2">{peopleTitle}</h2>
                <div className="bd-chips">
                  {filters.map(([key, label, count]) => (
                    <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
                      {label}<b>{count}</b>
                    </button>
                  ))}
                  {viewingAway && (
                    <button type="button" aria-pressed={remoteOnly} onClick={() => setRemoteOnly((r) => !r)}>
                      Remote-friendly only
                    </button>
                  )}
                </div>
              </div>
              {viewingAway && remoteOnly && hiddenSkillCount > 0 && (
                <p className="bd-muted">({hiddenSkillCount} in-person skills hidden)</p>
              )}

              {shown.length === 0 && (
                <div className="bd-empty">
                  <p>{filter === "saved"
                    ? "Nothing saved yet. Tap a star to keep someone for later."
                    : filter === "matches"
                      ? "No two-way matches yet. Add more skills to your profile to find some."
                      : viewingAway
                        ? "No one to show here yet. Try another campus, clear filters, or check back soon."
                        : "Your campus board is quiet right now. Share Campus Barter with friends to get it started."}</p>
                </div>
              )}

              <div className="bd-grid">
                {shown.map((v) => {
                  const id = personId(v.person);
                  return (
                    <PersonCard
                      key={id}
                      me={currentUser}
                      person={v.person}
                      showCampus={viewingAway}
                      shownOffers={v.shownOffers}
                      isMatch={v.match}
                      saved={savedIds.includes(id)}
                      onSave={() => toggleSave(id)}
                      onPropose={() => openProposeModal(v.person)}
                    />
                  );
                })}
              </div>
            </>
          )}
        </main>

        <div className="bd-dock" role="navigation" aria-label="Sections">
          {NAV.map(({ key, label, path, Icon }) => (
            <button key={key} type="button" className={key === "board" ? "on" : ""} aria-current={key === "board" ? "page" : undefined} onClick={() => navigate(path)}>
              <Icon />{label}{key === "trades" && <TradeBadge />}
            </button>
          ))}
        </div>

        {toast && <div className="bd-toast" role="status">{toast}</div>}

        {proposeTarget && (
          <ProposeSheet
            me={currentUser}
            target={proposeTarget}
            offer={proposeOffer}
            need={proposeNeed}
            terms={proposeTerms}
            error={proposeError}
            sending={proposeSending}
            onOffer={setProposeOffer}
            onNeed={setProposeNeed}
            onTerms={setProposeTerms}
            onSend={sendProposal}
            onClose={closeProposeModal}
          />
        )}

        {signOutConfirmOpen && <SignOutSheet onConfirm={confirmSignOut} onClose={() => setSignOutConfirmOpen(false)} />}

        <SuspendedModal suspension={suspension} onClose={() => setSuspension(null)} />

        <VerifyEmailModal
          open={verifyPromptOpen}
          currentUser={currentUser}
          onClose={() => setVerifyPromptOpen(false)}
        />

        <GuidelinesModal
          open={guidelinesOpen}
          onClose={() => {
            localStorage.setItem("seenGuidelines", "1");
            setGuidelinesOpen(false);
          }}
        />

      </div>
    </div>
  );
}

export default Dashboard;
