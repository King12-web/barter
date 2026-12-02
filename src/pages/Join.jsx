import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import Spinner from "../components/Spinner.jsx";
import { AuthShell, EyeIcon, LockIcon, MailIcon } from "../components/AuthShell.jsx";
import { signUp, sendWelcomeEmail } from "../lib/auth.js";
import { saveProfile } from "../lib/db.js";
import { INSTITUTIONS, INSTITUTION_NAMES } from "../data/institutions.js";

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NIGERIAN_NUMBER = /^(0[7-9][0-1]\d{8}|234[7-9][0-1]\d{8})$/;
const STEP_LABELS = ["Account", "Campus", "Skills"];
const OFFER_IDEAS = ["cv design", "maths tutoring", "photography", "web design"];
const MAX_SKILLS = 15;
const MAX_SKILL_LENGTH = 40;

const cleanSkill = (value) => value.trim().toLowerCase();

const Cross = () => <svg viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>;
const Plus = () => <svg viewBox="0 0 24 24" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>;
const Tick = () => <svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>;

/* Chip editor: Enter or comma adds a skill, duplicates are ignored,
   everything is lower-cased. */
function SkillChips({ id, tone, skills, draft, onDraft, onChange, placeholder, bad }) {
  function add(value) {
    const skill = cleanSkill(value).slice(0, MAX_SKILL_LENGTH);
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
    <div className={"au-chips" + (bad ? " bad" : "")}>
      {skills.map((skill) => (
        <span className={"au-chip " + tone} key={skill}>
          {skill}
          <button type="button" aria-label={"Remove " + skill} onClick={() => onChange(skills.filter((s) => s !== skill))}><Cross /></button>
        </span>
      ))}
      <input id={id} type="text" maxLength={MAX_SKILL_LENGTH} placeholder={skills.length ? "Add another skill" : placeholder}
        value={draft} onChange={(e) => onDraft(e.target.value)} onKeyDown={handleKey} onBlur={() => draft.trim() && add(draft)} />
    </div>
  );
}

function Join() {
  useEffect(() => { document.title = "Join the Board | Campus Barter"; }, []);
  const navigate = useNavigate();

  // which step is showing, or "done" for the success screen
  const [step, setStep] = useState(1);
  const [returningName, setReturningName] = useState(null);

  // step 1: account
  const [fullName, setFullName] = useState("");
  const [website, setWebsite] = useState(""); // honeypot, never shown to real users
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [showPass1, setShowPass1] = useState(false);
  const [showPass2, setShowPass2] = useState(false);

  // step 2: campus
  const [institution, setInstitution] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [suggestHits, setSuggestHits] = useState([]);
  const [suggestOpen, setSuggestOpen] = useState(false);

  // step 3: skills
  const [offers, setOffers] = useState([]);
  const [needs, setNeeds] = useState([]);
  const [offerDraft, setOfferDraft] = useState("");
  const [needDraft, setNeedDraft] = useState("");

  const [errors, setErrors] = useState({});
  const [signupError, setSignupError] = useState("");
  const [loadingStage, setLoadingStage] = useState(null); // null | "creating" | "saving"
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const createdUser = useRef(null);

  // Someone already set up on this device goes straight to the welcome-back screen.
  useEffect(() => {
    const existing = localStorage.getItem("currentUser");
    if (existing !== null) {
      try {
        const user = JSON.parse(existing);
        setReturningName(String(user.name || "").split(" ")[0] || "there");
        setStep("done");
      } catch {
        localStorage.removeItem("currentUser");
      }
    }
  }, []);

  // Click outside closes the institution suggestions.
  const suggestBoxRef = useRef(null);
  useEffect(() => {
    function handleDocClick(event) {
      if (suggestBoxRef.current && !suggestBoxRef.current.contains(event.target)) {
        setSuggestOpen(false);
      }
    }
    document.addEventListener("click", handleDocClick);
    return () => document.removeEventListener("click", handleDocClick);
  }, []);

  function runInstitutionSearch(value) {
    const term = value.trim().toLowerCase();
    if (term.length < 2) {
      setSuggestOpen(false);
      return;
    }
    const hits = INSTITUTIONS.filter(
      (inst) => inst.name.toLowerCase().includes(term) || inst.code.toLowerCase().includes(term)
    ).slice(0, 8);
    setSuggestHits(hits);
    setSuggestOpen(true);
  }

  function handleInstitutionChange(value) {
    setInstitution(value);
    runInstitutionSearch(value);
  }

  function pickInstitution(name) {
    setInstitution(name);
    setSuggestOpen(false);
    setErrors((prev) => ({ ...prev, inst: false }));
  }

  function goToStep(n) {
    setErrors({});
    setSignupError("");
    setSuggestOpen(false);
    setStep(n);
    window.scrollTo(0, 0);
  }

  function next1() {
    if (website !== "") return;
    const err = {};
    if (fullName.trim().length < 2) err.name = true;
    if (EMAIL_SHAPE.test(email.trim()) === false) err.email = true;
    if (password.length < 6) err.pass = true;
    else if (password2 !== password) err.pass2 = true;
    if (Object.keys(err).length > 0) { setErrors(err); return; }
    goToStep(2);
  }

  function next2() {
    const err = {};
    const instValue = institution.trim();
    if (instValue === "" || (INSTITUTION_NAMES.includes(instValue) === false && instValue !== "Other")) err.inst = true;
    if (NIGERIAN_NUMBER.test(whatsapp.replace(/\D/g, "")) === false) err.wa = true;
    if (Object.keys(err).length > 0) { setErrors(err); return; }
    goToStep(3);
  }

  async function handleSubmit() {
    setSignupError("");

    // Anything typed but not yet added still counts.
    const draftOffer = cleanSkill(offerDraft).slice(0, MAX_SKILL_LENGTH);
    const draftNeed = cleanSkill(needDraft).slice(0, MAX_SKILL_LENGTH);
    const finalOffers = draftOffer && !offers.includes(draftOffer) && offers.length < MAX_SKILLS ? [...offers, draftOffer] : offers;
    const finalNeeds = draftNeed && !needs.includes(draftNeed) && needs.length < MAX_SKILLS ? [...needs, draftNeed] : needs;
    setOffers(finalOffers);
    setNeeds(finalNeeds);
    setOfferDraft("");
    setNeedDraft("");

    const err = {};
    if (finalOffers.length === 0) err.offers = true;
    if (agreedToTerms === false) err.agree = true;
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    setLoadingStage("creating");

    /* If the account was created on an earlier tap but the profile
       could not be saved, reuse it instead of signing up again. */
    const result = createdUser.current
      ? { ok: true, user: createdUser.current }
      : await signUp(email.trim().toLowerCase(), password);

    if (result.ok === false) {
      setLoadingStage(null);
      setSignupError(result.message);
      return;
    }
    createdUser.current = result.user;

    const digits = whatsapp.replace(/\D/g, "");
    const profile = {
      name: fullName.trim(),
      email: email.trim().toLowerCase(),
      institution: institution.trim(),
      whatsapp: digits,
      offers: finalOffers,
      needs: finalNeeds,
      rating: null,
      trades: 0,
      joined: new Date().toISOString(),
    };

    setLoadingStage("saving");
    let saveResult = await saveProfile(result.user.uid, profile);
    if (saveResult.ok === false) saveResult = await saveProfile(result.user.uid, profile);
    if (saveResult.ok === false) {
      console.error("Cloud profile save failed:", saveResult.message);
      setLoadingStage(null);
      setSignupError("Your account was created, but we couldn't save your profile. Check your connection and tap the button again.");
      return;
    }

    const currentUser = { uid: result.user.uid, ...profile };
    localStorage.setItem("currentUser", JSON.stringify(currentUser));

    /* Fire-and-forget: one email failing to send must never block
       someone from finishing signup. It covers welcome and
       verification in a single message. */
    sendWelcomeEmail();

    setLoadingStage(null);
    setStep("done");
  }

  const joinBtnText =
    loadingStage === "creating" ? "Creating your account..." :
    loadingStage === "saving" ? "Saving your profile..." :
    "Join the board";

  const stepNum = step === "done" ? 4 : step;
  const ideas = OFFER_IDEAS.filter((idea) => !offers.includes(idea)).slice(0, 3);

  return (
    <AuthShell
      alt={<>Already on the board? <Link to="/signin">Sign in</Link></>}
      pitch={
        <>
          <h2>Put your skills on the <em>board.</em></h2>
          <p>Three quick steps and your campus can start matching with you.</p>
          <ol className="au-steps" aria-label="Sign up steps">
            {STEP_LABELS.map((label, i) => {
              const n = i + 1;
              const state = n < stepNum ? "done" : n === stepNum ? "now" : "";
              return (
                <li key={label} className={state} aria-current={state === "now" ? "step" : undefined}>
                  <i>{state === "done" ? <Tick /> : n}</i>{label}
                </li>
              );
            })}
          </ol>
        </>
      }
    >
      {typeof step === "number" && (
        <div className="au-bars" aria-hidden="true">
          {[1, 2, 3].map((n) => <span key={n} className={n <= step ? "on" : ""}></span>)}
        </div>
      )}

      {step === 1 && (
        <div className="au-stage" key="s1">
          <p className="au-kicker">STEP 1 OF 3</p>
          <h1>Create your account</h1>
          <p className="au-hint">This gets you on the board. Your campus is next.</p>

          <div className="au-form">
            <div className="au-f">
              <label className="au-l" htmlFor="fullName">Full name</label>
              <div className={"au-field" + (errors.name ? " bad" : "")}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                <input id="fullName" type="text" autoComplete="name" maxLength={60} placeholder="e.g. Adaeze Michael" autoFocus
                  value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <p className="au-note">This can't be changed after you join, so make sure it's right.</p>
              {errors.name && <p className="au-err" role="alert">Enter your name to continue.</p>}
            </div>

            <div className="au-hp" aria-hidden="true">
              <label htmlFor="website">Website</label>
              <input id="website" type="text" tabIndex="-1" autoComplete="off"
                value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>

            <div className="au-f">
              <label className="au-l" htmlFor="email">Email address</label>
              <div className={"au-field" + (errors.email ? " bad" : "")}>
                <MailIcon />
                <input id="email" type="email" autoComplete="email" placeholder="e.g. adaeze@gmail.com"
                  value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              {errors.email && <p className="au-err" role="alert">Enter a valid email address.</p>}
            </div>

            <div className="au-f">
              <label className="au-l" htmlFor="password">Password</label>
              <div className={"au-field" + (errors.pass ? " bad" : "")}>
                <LockIcon />
                <input id="password" type={showPass1 ? "text" : "password"} autoComplete="new-password" placeholder="At least 6 characters"
                  value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" className="au-peekbtn" onClick={() => setShowPass1(!showPass1)} aria-label={showPass1 ? "Hide password" : "Show password"}><EyeIcon /></button>
              </div>
              {errors.pass && <p className="au-err" role="alert">Password needs at least 6 characters.</p>}
            </div>

            <div className="au-f">
              <label className="au-l" htmlFor="password2">Confirm password</label>
              <div className={"au-field" + (errors.pass2 ? " bad" : "")}>
                <LockIcon />
                <input id="password2" type={showPass2 ? "text" : "password"} autoComplete="new-password" placeholder="Type it again"
                  value={password2} onChange={(e) => setPassword2(e.target.value)} />
                <button type="button" className="au-peekbtn" onClick={() => setShowPass2(!showPass2)} aria-label={showPass2 ? "Hide password" : "Show password"}><EyeIcon /></button>
              </div>
              {errors.pass2 && <p className="au-err" role="alert">Passwords don't match.</p>}
            </div>

            <div className="au-btns"><button type="button" className="au-btn au-navy" onClick={next1}>Continue</button></div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="au-stage" key="s2">
          <p className="au-kicker">STEP 2 OF 3</p>
          <h1>Your campus</h1>
          <p className="au-hint">Your board starts at your own institution.</p>

          <div className="au-form">
            <div className="au-f">
              <label className="au-l" htmlFor="institution">Institution</label>
              <div className="au-anchor" ref={suggestBoxRef}>
                <div className={"au-field" + (errors.inst ? " bad" : "")}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21h18" /><path d="M5 21V9l7-5 7 5v12" /><path d="M9 21v-6h6v6" /></svg>
                  <input id="institution" type="text" autoComplete="off" placeholder="Start typing, e.g. Lagos or YCT"
                    value={institution}
                    onChange={(e) => handleInstitutionChange(e.target.value)}
                    onFocus={() => runInstitutionSearch(institution)}
                    onKeyDown={(e) => { if (e.key === "Escape") setSuggestOpen(false); }} />
                </div>
                {suggestOpen && (
                  <div className="au-suggest" role="listbox" aria-label="Institutions">
                    {suggestHits.length === 0 && <p className="au-note" style={{ padding: "10px 12px" }}>No match found. Pick "Other" below.</p>}
                    {suggestHits.map((hit) => (
                      <button type="button" role="option" key={hit.name} onClick={() => pickInstitution(hit.name)}>
                        <span>{hit.name}</span><small>{hit.code}</small>
                      </button>
                    ))}
                    <button type="button" role="option" onClick={() => pickInstitution("Other")}>
                      <span>Other</span><small>My institution is not listed</small>
                    </button>
                  </div>
                )}
              </div>
              <p className="au-note">Can't find yours? Type it and pick "Other" from the suggestions.</p>
              {errors.inst && <p className="au-err" role="alert">Choose an institution from the list. Your board starts there.</p>}
            </div>

            <div className="au-f">
              <label className="au-l" htmlFor="whatsapp">WhatsApp number</label>
              <div className={"au-field" + (errors.wa ? " bad" : "")}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                <input id="whatsapp" type="tel" autoComplete="tel" placeholder="e.g. 08012345678"
                  value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
              </div>
              {errors.wa && <p className="au-err" role="alert">Enter a real Nigerian mobile number (e.g. 08012345678).</p>}
              <div className="au-trust"><LockIcon /><span>Only shared when you accept a trade. Never on your profile.</span></div>
            </div>

            <div className="au-btns">
              <button type="button" className="au-btn au-navy" onClick={next2}>Continue</button>
              <button type="button" className="au-btn au-quiet" onClick={() => goToStep(1)}>Back</button>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="au-stage" key="s3">
          <p className="au-kicker">STEP 3 OF 3</p>
          <h1>Your skills</h1>
          <p className="au-hint">Type a skill and press Enter. This is how matches find you.</p>

          <div className="au-form">
            <div className="au-f">
              <label className="au-l" htmlFor="offersInput"><span className="au-dot" style={{ background: "#16a34a" }}></span>Skills you offer</label>
              <SkillChips id="offersInput" tone="au-g" skills={offers} draft={offerDraft} onDraft={setOfferDraft}
                onChange={(next) => { setOffers(next); setErrors((prev) => ({ ...prev, offers: false })); }}
                placeholder="e.g. CV design, maths tutoring" bad={errors.offers} />
              {errors.offers && <p className="au-err" role="alert">Add at least one skill. Everyone brings something.</p>}
              {ideas.length > 0 && (
                <div className="au-ideas">
                  <small>Ideas:</small>
                  {ideas.map((idea) => (
                    <button type="button" className="au-idea" key={idea} onClick={() => { setOffers([...offers, idea]); setErrors((prev) => ({ ...prev, offers: false })); }}><Plus />{idea}</button>
                  ))}
                </div>
              )}
            </div>

            <div className="au-f">
              <label className="au-l" htmlFor="needsInput"><span className="au-dot" style={{ background: "#f97316" }}></span>Skills you need <span style={{ fontWeight: 500, color: "var(--muted)" }}>(optional)</span></label>
              <SkillChips id="needsInput" tone="au-o" skills={needs} draft={needDraft} onDraft={setNeedDraft} onChange={setNeeds}
                placeholder="e.g. laptop repair, public speaking" />
              <p className="au-note">This is how matches find you. You can add more later from your profile.</p>
            </div>

            <label className="au-agree">
              <input type="checkbox" checked={agreedToTerms}
                onChange={(e) => { setAgreedToTerms(e.target.checked); setErrors((prev) => ({ ...prev, agree: false })); }} />
              <span>
                I agree to Campus Barter's <Link to="/terms" target="_blank">Terms of Service</Link> and <Link to="/privacy" target="_blank">Privacy Policy</Link>.
              </span>
            </label>
            {errors.agree && <p className="au-err" role="alert">Please agree to the Terms and Privacy Policy to continue.</p>}

            <div className="au-btns">
              <button type="button" className="au-btn au-gold" onClick={handleSubmit} disabled={loadingStage !== null}>
                {loadingStage !== null && <Spinner color="var(--navy)" size={18} />}
                {joinBtnText}
              </button>
              <button type="button" className="au-btn au-quiet" onClick={() => goToStep(2)} disabled={loadingStage !== null}>Back</button>
            </div>
            {signupError && <div className="au-notice" role="alert">{signupError}</div>}
          </div>
        </div>
      )}

      {step === "done" && (
        <div className="au-stage au-finish">
          <div className="au-tick"><Tick /></div>
          <h1>You're on the board!</h1>
          <p className="au-hint">
            {returningName
              ? "Welcome back, " + returningName + ". You're already set up."
              : fullName.trim().split(" ")[0] + ", we sent a verification link to your email. Verify it, then your board at " + institution + " is waiting."}
          </p>
          <button type="button" className="au-btn au-navy" onClick={() => navigate("/signin")}>Sign in to continue</button>
          <p className="au-note">Signing in confirms your account works and checks your verification status.</p>
        </div>
      )}
    </AuthShell>
  );
}

export default Join;
