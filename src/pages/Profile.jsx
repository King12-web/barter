import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import Spinner from "../components/Spinner.jsx";
import { signOutUser } from "../lib/auth.js";
import { getProfile, saveProfile, getAllProfiles } from "../lib/db.js";
import { recalcMyRating } from "../lib/trades.js";
import { logActivity } from "../lib/activity.js";
import { uploadAvatar } from "../lib/upload.js";
import GuidelinesModal from "../components/GuidelinesModal.jsx";
import SuggestionModal from "../components/SuggestionModal.jsx";
import Loading from "../components/Loading.jsx";
import ActionButton from "../components/ActionButton.jsx";
import { SignOutSheet } from "../components/board/Dialogs.jsx";
import {
  SwapIcon, HomeIcon, ListIcon, UserIcon, BookmarkIcon, BellIcon, StarIcon, CheckIcon,
} from "../components/board/Icons.jsx";
import { useSupportUnread } from "../lib/useSupportUnread.js";
import { initials, cleanPerson } from "../lib/board.js";
import { badgesFor } from "../lib/badges.js";
import BadgeIcon from "../components/board/BadgeIcon.jsx";
import { text, list } from "../lib/safe.js";
import "../board.css";
import "../profile.css";

const NAV = [
  { key: "board", label: "Board", path: "/dashboard", Icon: HomeIcon },
  { key: "matches", label: "Matches", path: "/matches", Icon: SwapIcon },
  { key: "trades", label: "Trades", path: "/trades", Icon: ListIcon },
  { key: "profile", label: "Profile", path: "/profile", Icon: UserIcon },
];

const NIGERIAN_NUMBER = /^(0[7-9][0-1]\d{8}|234[7-9][0-1]\d{8})$/;

const MAX_SKILLS = 15;
const MAX_SKILL_LENGTH = 40;
const cleanSkill = (value) => value.trim().toLowerCase().slice(0, MAX_SKILL_LENGTH);
const sameList = (a, b) => a.length === b.length && a.every((value, i) => value === b[i]);

function joinedLabel(value) {
  const date = value ? new Date(value) : null;
  if (date === null || Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
}

const Cross = () => <svg className="bd-icon" viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>;
const Plus = () => <svg className="bd-icon" viewBox="0 0 24 24" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>;

/* Chip editor: Enter or comma adds a skill, duplicates are ignored,
   everything is lower-cased. The typed-but-not-added text is kept by
   the page so Save can include it. */
function SkillEditor({ id, label, tone, skills, draft, onDraft, onChange, placeholder }) {
  function add(value) {
    const skill = cleanSkill(value);
    if (skill && !skills.includes(skill) && skills.length < MAX_SKILLS) onChange([...skills, skill]);
    onDraft("");
  }

  function handleKey(event) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(draft);
    } else if (event.key === "Backspace" && draft === "" && skills.length > 0) {
      onChange(skills.slice(0, -1));
    }
  }

  return (
    <div className="pf-chips">
      {skills.map((skill) => (
        <span className={"pf-chip " + tone} key={skill}>
          {skill}
          <button type="button" aria-label={"Remove " + skill} onClick={() => onChange(skills.filter((s) => s !== skill))}><Cross /></button>
        </span>
      ))}
      <input id={id} type="text" maxLength={MAX_SKILL_LENGTH} aria-label={label} placeholder={skills.length ? "Add another skill" : placeholder}
        value={draft} onChange={(e) => onDraft(e.target.value)} onKeyDown={handleKey} onBlur={() => draft.trim() && add(draft)} />
    </div>
  );
}

function Profile() {
  useEffect(() => { document.title = "My Profile | Campus Barter"; }, []);
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState(null);
  const [checked, setChecked] = useState(false);

  const [offers, setOffers] = useState([]);
  const [needs, setNeeds] = useState([]);
  const [offerDraft, setOfferDraft] = useState("");
  const [needDraft, setNeedDraft] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [waTouched, setWaTouched] = useState(false);

  const [saveError, setSaveError] = useState("");
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [guidelinesOpen, setGuidelinesOpen] = useState(false);
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const uid = currentUser?.uid;
  const supportUnread = useSupportUnread(uid);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [wanted, setWanted] = useState([]);

  function applyProfile(fresh) {
    setCurrentUser(fresh);
    setOffers(list(fresh.offers));
    setNeeds(list(fresh.needs));
    setWhatsapp(text(fresh.whatsapp));
  }

  useEffect(() => {
    const stored = localStorage.getItem("currentUser");
    if (stored === null) {
      setChecked(true);
      return;
    }
    const user = JSON.parse(stored);

    recalcMyRating().then(() => {
      getProfile(user.uid).then((result) => {
        const fresh = result.ok && result.data !== null
          ? { uid: user.uid, ...result.data }
          : user;
        applyProfile(fresh);
        localStorage.setItem("currentUser", JSON.stringify(fresh));
        setChecked(true);
      });
    });
  }, []);

  /* "Wanted by other students": skills other people list as needs
     that this person could add. Best effort, the page works without it. */
  useEffect(() => {
    if (uid === undefined) return;
    let cancelled = false;
    getAllProfiles().then((result) => {
      if (cancelled || !result.ok) return;
      const counts = new Map();
      result.data.map(cleanPerson).filter((p) => p.uid !== uid).forEach((p) => {
        p.needs.forEach((skill) => counts.set(skill, (counts.get(skill) || 0) + 1));
      });
      setWanted([...counts.entries()].sort((a, b) => b[1] - a[1]).map(([skill]) => skill).slice(0, 12));
    });
    return () => { cancelled = true; };
  }, [uid]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const savedOffers = useMemo(() => list(currentUser?.offers), [currentUser]);
  const savedNeeds = useMemo(() => list(currentUser?.needs), [currentUser]);
  const savedWhatsapp = text(currentUser?.whatsapp);

  const finalOffers = offerDraft.trim() && !offers.includes(cleanSkill(offerDraft)) && offers.length < MAX_SKILLS ? [...offers, cleanSkill(offerDraft)] : offers;
  const finalNeeds = needDraft.trim() && !needs.includes(cleanSkill(needDraft)) && needs.length < MAX_SKILLS ? [...needs, cleanSkill(needDraft)] : needs;
  const digits = whatsapp.replace(/\D/g, "");
  const phoneOk = NIGERIAN_NUMBER.test(digits);
  const dirty = currentUser !== null && (!sameList(finalOffers, savedOffers) || !sameList(finalNeeds, savedNeeds) || digits !== savedWhatsapp.replace(/\D/g, ""));
  const suggestions = wanted.filter((skill) => !needs.includes(skill) && !offers.includes(skill)).slice(0, 3);

  async function handlePhotoChange(event) {
    const file = event.target.files[0];
    if (!file) return;

    setPhotoError("");
    setUploadingPhoto(true);

    const result = await uploadAvatar(file);
    setUploadingPhoto(false);

    if (result.ok === false) {
      setPhotoError(result.message);
      return;
    }

    const saveResult = await saveProfile(currentUser.uid, { photoURL: result.url });
    if (saveResult.ok === false) {
      setPhotoError("Photo uploaded, but saving it to your profile failed. Try again.");
      return;
    }

    const updated = { ...currentUser, photoURL: result.url };
    setCurrentUser(updated);
    localStorage.setItem("currentUser", JSON.stringify(updated));
  }

  async function handleSave() {
    setSaveError("");

    if (finalOffers.length === 0) {
      setSaveError("List at least one skill you offer.");
      return;
    }
    if (!phoneOk) {
      setWaTouched(true);
      setSaveError("Enter a real Nigerian mobile number (e.g. 08012345678).");
      return;
    }

    setSaving(true);
    const updates = { offers: finalOffers, needs: finalNeeds, whatsapp: digits };
    const result = await saveProfile(currentUser.uid, updates);
    setSaving(false);

    if (result.ok === false) {
      setSaveError(result.message);
      return;
    }

    const updated = { ...currentUser, ...updates };
    applyProfile(updated);
    setOfferDraft("");
    setNeedDraft("");
    localStorage.setItem("currentUser", JSON.stringify(updated));
    setToast("Profile saved");

    logActivity(currentUser.uid, "Your profile changes were saved successfully.");
  }

  function handleDiscard() {
    setOffers(savedOffers);
    setNeeds(savedNeeds);
    setWhatsapp(savedWhatsapp);
    setOfferDraft("");
    setNeedDraft("");
    setWaTouched(false);
    setSaveError("");
  }

  async function confirmSignOut() {
    await signOutUser();
    setSignOutConfirmOpen(false);
    localStorage.removeItem("currentUser");
    navigate("/");
  }

  const name = text(currentUser?.name, "Student");
  const showPhoneError = (waTouched || saveError.startsWith("Enter a real")) && !phoneOk && whatsapp !== "";

  return (
    <div className="dash-shell bd pf">
      <div className="bd-page">

        <header className="bd-top">
          <div className="bd-in bd-bar">
            <div className="bd-logo">
              <span className="bd-mark"><SwapIcon /></span>
              <p className="bd-brand">Campus <span>Barter</span></p>
            </div>
            <div className="bd-nav" role="navigation" aria-label="Main">
              {NAV.map(({ key, label, path, Icon }) => (
                <button key={key} type="button" className={key === "profile" ? "on" : ""} aria-current={key === "profile" ? "page" : undefined} onClick={() => navigate(path)}>
                  <Icon />{label}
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

        {!checked && <div className="bd-in pf-state"><Loading label="Loading your profile..." /></div>}

        {checked && currentUser === null && (
          <div className="bd-in pf-state">
            <div className="bd-empty">
              Sign in to view your profile.<br /><br />
              <Link to="/signin" style={{ color: "var(--blue-text)", fontWeight: 700 }}>Sign in</Link>
            </div>
          </div>
        )}

        {checked && currentUser !== null && (
          <>
            <section className="pf-band">
              <svg className="pf-curve" viewBox="0 0 520 320" aria-hidden="true"><path d="M10 200 Q130 40 260 120 T510 90" /><path d="M10 255 Q150 100 280 175 T515 150" /><path d="M10 310 Q170 160 300 230 T520 210" /></svg>
              <div className="bd-in pf-id">
                <div className="pf-who">
                  <div className="pf-photo">
                    <div className="pf-avatar">
                      {text(currentUser.photoURL) ? <img src={currentUser.photoURL} alt="" /> : initials(name)}
                    </div>
                    <label className="pf-cam" aria-label="Change profile photo">
                      <span>{uploadingPhoto ? <Spinner size={14} /> : <svg className="bd-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>}</span>
                      <input type="file" accept="image/*" onChange={handlePhotoChange} disabled={uploadingPhoto} />
                    </label>
                  </div>
                  <div className="pf-name">
                    <h1>{name}</h1>
                    <p className="pf-meta">{text(currentUser.institution)}</p>
                    <p className="pf-private">
                      <svg className="bd-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                      {text(currentUser.email)} · private
                    </p>
                  </div>
                </div>
                <div className="pf-stats">
                  <div className="pf-stat"><b>{currentUser.rating == null ? "New" : currentUser.rating}</b><span>Rating</span></div>
                  <div className="pf-stat"><b>{currentUser.trades || 0}</b><span>Trades</span></div>
                  <div className="pf-stat"><b>{joinedLabel(currentUser.joined)}</b><span>Joined</span></div>
                </div>
              </div>
              {(uploadingPhoto || photoError) && (
                <div className="bd-in">
                  {uploadingPhoto && <p className="pf-photo-note" role="status">Uploading photo...</p>}
                  {photoError && <p className="pf-photo-note pf-photo-error" role="alert">{photoError}</p>}
                </div>
              )}
            </section>

            <main className="bd-in pf-main">
              <div className="pf-col">
                <section className="pf-card">
                  <h2><span className="pf-dot" style={{ background: "#16a34a" }}></span>Skills you offer</h2>
                  <SkillEditor id="pf-offers" label="Add a skill you offer" tone="g" skills={offers} draft={offerDraft}
                    onDraft={setOfferDraft} onChange={setOffers} placeholder="e.g. CV design" />
                  <p className="bd-muted">Type a skill and press Enter. Students see these on the Board.</p>
                </section>

                <section className="pf-card">
                  <h2><span className="pf-dot" style={{ background: "#f97316" }}></span>Skills you need</h2>
                  <SkillEditor id="pf-needs" label="Add a skill you need" tone="o" skills={needs} draft={needDraft}
                    onDraft={setNeedDraft} onChange={setNeeds} placeholder="e.g. photography" />
                  {suggestions.length > 0 && (
                    <div className="pf-addrow">
                      <small>Wanted by other students:</small>
                      {suggestions.map((skill) => (
                        <button type="button" className="pf-sug" key={skill} onClick={() => setNeeds([...needs, skill])}><Plus />{skill}</button>
                      ))}
                    </div>
                  )}
                </section>

                <section className="pf-card">
                  <h2>WhatsApp number</h2>
                  <label className={"pf-field" + (showPhoneError ? " bad" : "")}>
                    <svg className="bd-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                    <input type="tel" aria-label="WhatsApp number" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} onBlur={() => setWaTouched(true)} />
                  </label>
                  {showPhoneError && <p className="pf-err" role="alert">Enter a real Nigerian mobile number, like 08012345678.</p>}
                  <div className="pf-lock">
                    <svg className="bd-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                    <span>Private. Only shared with a student once you both accept a trade.</span>
                  </div>
                </section>
              </div>

              <aside className="pf-col pf-side">
                <section className="pf-card pf-preview" aria-live="polite">
                  <span className="pf-tag">HOW OTHERS SEE YOU</span>
                  <div className="pf-mini">
                    <div className="pf-mini-row">
                      <div className="pf-mini-av">{text(currentUser.photoURL) ? <img src={currentUser.photoURL} alt="" /> : initials(name)}</div>
                      <div>
                        <h3>{name}</h3>
                        <p className="pf-rate"><StarIcon filled />{currentUser.rating == null ? "New" : currentUser.rating} · {currentUser.trades || 0} trades</p>
                      </div>
                    </div>
                    <div><p className="pf-lab">OFFERS</p><div className="pf-pills">{finalOffers.map((s) => <span className="g" key={s}>{s}</span>)}{finalOffers.length === 0 && <em>Nothing yet</em>}</div></div>
                    <div><p className="pf-lab">NEEDS</p><div className="pf-pills">{finalNeeds.map((s) => <span className="o" key={s}>{s}</span>)}{finalNeeds.length === 0 && <em>Nothing yet</em>}</div></div>
                  </div>
                  <p className="bd-muted">Your email and WhatsApp number are never shown here.</p>
                </section>

                <section className="pf-card">
                  <h2>Your badges</h2>
                  <ul className="pf-badges">
                    {badgesFor(currentUser).map((badge) => (
                      <li key={badge.key} className={badge.earned ? "earned" : ""}>
                        <span className="pf-badge-icon"><BadgeIcon name={badge.icon} /></span>
                        <span className="pf-badge-text"><b>{badge.label}</b><small>{badge.hint}</small></span>
                        <span className="pf-badge-state">{badge.earned ? "Earned" : "Locked"}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="pf-card">
                  <div className="pf-acts">
                    <div className="pf-two">
                      <button type="button" className="pf-btn pf-navy" onClick={() => setGuidelinesOpen(true)}>
                        <svg className="bd-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>Guidelines
                      </button>
                      <button type="button" className="pf-btn pf-navy" onClick={() => setSuggestionOpen(true)}>
                        <svg className="bd-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" /></svg>Suggest
                      </button>
                    </div>
                    <Link className="pf-btn pf-help" to="/support">
                      <svg className="bd-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
                      Help &amp; support
                      {supportUnread && <span className="pf-badge">New reply</span>}
                    </Link>
                    <button type="button" className="pf-btn pf-out" onClick={() => setSignOutConfirmOpen(true)}>
                      <svg className="bd-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
                      Sign out
                    </button>
                  </div>
                </section>
              </aside>
            </main>

            {dirty && (
              <div className="pf-save" role="region" aria-label="Unsaved changes">
                <p>{saveError ? <span className="pf-save-err">{saveError}</span> : "You have unsaved changes"}</p>
                <button type="button" className="pf-quiet" onClick={handleDiscard} disabled={saving}>Discard</button>
                <ActionButton className="pf-go" onClick={handleSave} busy={saving} busyText="Saving...">Save changes</ActionButton>
              </div>
            )}
          </>
        )}

        <div className="bd-dock" role="navigation" aria-label="Sections">
          {NAV.map(({ key, label, path, Icon }) => (
            <button key={key} type="button" className={key === "profile" ? "on" : ""} aria-current={key === "profile" ? "page" : undefined} onClick={() => navigate(path)}>
              <Icon />{label}
            </button>
          ))}
        </div>

        {toast && <div className="bd-toast pf-toast" role="status"><CheckIcon /> {toast}</div>}

        {signOutConfirmOpen && <SignOutSheet onConfirm={confirmSignOut} onClose={() => setSignOutConfirmOpen(false)} />}

        <GuidelinesModal open={guidelinesOpen} onClose={() => setGuidelinesOpen(false)} />
        <SuggestionModal open={suggestionOpen} currentUser={currentUser} onClose={() => setSuggestionOpen(false)} />
      </div>
    </div>
  );
}

export default Profile;
