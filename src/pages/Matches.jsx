import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import PageShell from "../components/board/PageShell.jsx";
import MatchCard from "../components/board/MatchCard.jsx";
import { ProposeSheet } from "../components/board/Dialogs.jsx";
import { getProfilesByInstitution, getAllProfiles } from "../lib/db.js";
import { proposeTrade } from "../lib/trades.js";
import { isEmailVerified } from "../lib/auth.js";
import { saveListing, unsaveListing, getSavedListingIds } from "../lib/savedListings.js";
import VerifyEmailModal from "../components/VerifyEmailModal.jsx";
import SuspendedModal from "../components/SuspendedModal.jsx";
import { getMySuspension } from "../lib/suspension.js";
import { isMatch } from "../lib/matcher.js";
import { cleanPerson, personId } from "../lib/board.js";
import Loading from "../components/Loading.jsx";

function Matches() {
  useEffect(() => { document.title = "Matches | Campus Barter"; }, []);
  const [currentUser, setCurrentUser] = useState(null);
  const [checked, setChecked] = useState(false);
  const [scope, setScope] = useState("campus");
  const [allPeople, setAllPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState([]);

  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  const [modalTarget, setModalTarget] = useState(null);
  const [verifyPromptOpen, setVerifyPromptOpen] = useState(false);
  const [suspension, setSuspension] = useState(null);
  const [proposeOffer, setProposeOffer] = useState("");
  const [proposeNeed, setProposeNeed] = useState("");
  const [proposeTerms, setProposeTerms] = useState("");
  const [proposeError, setProposeError] = useState("");
  const [proposeSending, setProposeSending] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("currentUser");
    if (stored !== null) setCurrentUser(JSON.parse(stored));
    setChecked(true);
  }, []);

  useEffect(() => {
    if (currentUser === null) { setLoading(false); return; }
    setLoading(true);

    const fetchPromise = scope === "all"
      ? getAllProfiles()
      : getProfilesByInstitution(currentUser.institution);

    fetchPromise.then((result) => {
      setAllPeople(result.ok ? result.data.map(cleanPerson) : []);
      setLoading(false);
    });
  }, [scope, currentUser]);

  /* Load this user's saved matches once, when they're known — not
     re-fetched on every scope toggle, since saved ids don't depend
     on which people are currently listed. */
  useEffect(() => {
    if (currentUser === null) return;
    getSavedListingIds().then(setSavedIds);
  }, [currentUser]);

  function showToast(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2400);
  }

  const matches = currentUser !== null
    ? allPeople.filter((p) => p.uid !== currentUser.uid && isMatch(currentUser, p))
    : [];

  /* Optimistic toggle: update the UI immediately, then roll back
     only if the server call actually fails — feels instant on a
     normal connection instead of waiting on a round trip. */
  async function toggleSave(id) {
    const isSaved = savedIds.includes(id);
    setSavedIds((prev) => (isSaved ? prev.filter((x) => x !== id) : [...prev, id]));

    const result = isSaved ? await unsaveListing(id) : await saveListing(id);
    if (result.ok === false) {
      setSavedIds((prev) => (isSaved ? [...prev, id] : prev.filter((x) => x !== id)));
      showToast(result.message);
    }
  }

  async function openModal(person) {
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
    setModalTarget(person);
    setProposeOffer(currentUser.offers[0] || "");
    setProposeNeed(person.offers[0] || "");
    setProposeTerms("");
    setProposeError("");
  }
  function closeModal() { setModalTarget(null); }

  async function sendProposal() {
    setProposeError("");
    if (proposeOffer === "" || proposeNeed === "") {
      setProposeError("Both skills are required to propose a trade.");
      return;
    }
    setProposeSending(true);
    const result = await proposeTrade(currentUser, modalTarget, proposeOffer, proposeNeed, proposeTerms.trim());
    setProposeSending(false);

    if (result.ok === false) {
      setProposeError(result.message);
      return;
    }
    closeModal();
    showToast("Proposal sent to " + modalTarget.name + ". Track it on My Trades.");
  }

  const subtitle = currentUser === null
    ? "Sign in to see who you can swap skills with."
    : loading
      ? "Finding students who need what you offer..."
      : matches.length === 0
        ? "No two-way matches yet."
        : matches.length === 1
          ? "1 student can trade with you both ways."
          : matches.length + " students can trade with you both ways.";

  return (
    <PageShell
      active="matches"
      title="Your matches"
      subtitle={subtitle}
      uid={currentUser ? currentUser.uid : undefined}
      toast={toast}
      after={
        <>
          {modalTarget && (
            <ProposeSheet
              me={currentUser}
              target={modalTarget}
              offer={proposeOffer}
              need={proposeNeed}
              terms={proposeTerms}
              error={proposeError}
              sending={proposeSending}
              onOffer={setProposeOffer}
              onNeed={setProposeNeed}
              onTerms={setProposeTerms}
              onSend={sendProposal}
              onClose={closeModal}
            />
          )}
          <SuspendedModal suspension={suspension} onClose={() => setSuspension(null)} />
          <VerifyEmailModal open={verifyPromptOpen} currentUser={currentUser} onClose={() => setVerifyPromptOpen(false)} />
        </>
      }
    >
      {checked && currentUser === null && (
        <div className="bd-empty">
          Sign in to see your matches.<br /><br />
          <Link to="/signin" style={{ color: "var(--blue-text)", fontWeight: 700 }}>Sign in</Link>
        </div>
      )}

      {currentUser !== null && (
        <>
          <div className="bd-tools one">
            <div className="bd-chips" role="group" aria-label="Where to look">
              <button type="button" aria-pressed={scope === "campus"} onClick={() => setScope("campus")}>My campus</button>
              <button type="button" aria-pressed={scope === "all"} onClick={() => setScope("all")}>All campuses</button>
            </div>
          </div>

          {loading && <Loading label="Finding your matches..." />}

          {!loading && matches.length === 0 && (
            <div className="bd-empty">
              <p>No matches here yet. Try "All campuses" or check back once more students join.</p>
            </div>
          )}

          {!loading && matches.length > 0 && (
            <div className="bd-grid">
              {matches.map((m) => {
                const id = personId(m);
                return (
                  <MatchCard
                    key={id}
                    me={currentUser}
                    person={m}
                    showCampus={scope === "all"}
                    saved={savedIds.includes(id)}
                    onSave={() => toggleSave(id)}
                    onPropose={() => openModal(m)}
                  />
                );
              })}
            </div>
          )}
        </>
      )}
    </PageShell>
  );
}

export default Matches;
