import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import Spinner from "../components/Spinner.jsx";
import { AuthShell, EyeIcon, LockIcon, MailIcon } from "../components/AuthShell.jsx";
import { signIn, resetPassword } from "../lib/auth.js";
import { getProfile } from "../lib/db.js";

function SignIn() {
  const navigate = useNavigate();
  useEffect(() => { document.title = "Sign In | Campus Barter"; }, []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const [passError, setPassError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [btnText, setBtnText] = useState("Sign in");

  /* The notice is a bold lead phrase plus a plain rest. */
  const [noticeLead, setNoticeLead] = useState("");
  const [noticeRest, setNoticeRest] = useState("");
  const [noticeOk, setNoticeOk] = useState(false);

  const emailShape = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function clearNotice() {
    setNoticeLead("");
    setNoticeRest("");
    setNoticeOk(false);
  }

  async function handleSignIn(event) {
    event.preventDefault();
    if (loading) return;
    setEmailError(false);
    setPassError(false);
    clearNotice();

    let ok = true;
    const emailValue = email.trim().toLowerCase();
    if (emailShape.test(emailValue) === false) { setEmailError(true); ok = false; }
    if (password.length === 0) { setPassError(true); ok = false; }
    if (!ok) return;

    setLoading(true);
    setBtnText("Signing you in...");

    const result = await signIn(emailValue, password);

    if (result.ok === false) {
      setLoading(false);
      setBtnText("Sign in");
      setNoticeLead("Couldn't sign you in.");
      setNoticeRest(result.message);
      return;
    }

    setBtnText("Loading your profile...");
    const profileResult = await getProfile(result.user.uid);

    if (profileResult.ok && profileResult.data !== null) {
      const currentUser = { uid: result.user.uid, ...profileResult.data };
      localStorage.setItem("currentUser", JSON.stringify(currentUser));
    } else {
      localStorage.removeItem("currentUser");
    }

    if (result.user.emailVerified === false) {
      navigate("/dashboard?verify=1");
      return;
    }
    navigate("/dashboard");
  }

  async function handleForgotPassword() {
    setEmailError(false);
    clearNotice();
    const emailValue = email.trim().toLowerCase();

    if (emailShape.test(emailValue) === false) {
      setEmailError(true);
      setNoticeRest("Type your email above first, then tap Forgot password again.");
      return;
    }

    if (resetting) return;
    setResetting(true);
    const result = await resetPassword(emailValue);
    setResetting(false);
    if (result.ok) {
      setNoticeOk(true);
      setNoticeLead("Reset email sent to " + emailValue + ".");
      setNoticeRest("Check your inbox (and spam folder), follow the link, then come back and sign in.");
    } else {
      setNoticeLead("Couldn't send the reset email.");
      setNoticeRest(result.message);
    }
  }

  return (
    <AuthShell
      alt={<>New here? <Link to="/join">Join the board</Link></>}
      pitch={
        <>
          <h2>Your campus has the skill you <em>need.</em></h2>
          <p>Trade what you are good at for what you are missing. No money, just students helping students.</p>
          <div className="au-peek" aria-hidden="true">
            <div className="au-peek-row">
              <div className="au-peek-av">AM</div>
              <div><h3>Adaeze Michael</h3><small>University of Lagos</small></div>
              <span className="au-match">MATCH</span>
            </div>
            <div className="au-pills"><b>OFFERS</b><span className="au-g">laptop repair</span></div>
            <div className="au-pills"><b>NEEDS</b><span className="au-o">cv design</span></div>
          </div>
        </>
      }
    >
      <div className="au-stage">
        <h1>Welcome back</h1>
        <p className="au-hint">Sign in to see your matches and trades.</p>

        <form className="au-form" onSubmit={handleSignIn} noValidate>
          <div className="au-f">
            <label className="au-l" htmlFor="email">Email address</label>
            <div className={"au-field" + (emailError ? " bad" : "")}>
              <MailIcon />
              <input type="email" id="email" autoComplete="email" placeholder="e.g. adaeze@gmail.com"
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {emailError && <p className="au-err" role="alert">Enter a valid email address.</p>}
          </div>

          <div className="au-f">
            <label className="au-l" htmlFor="password">Password</label>
            <div className={"au-field" + (passError ? " bad" : "")}>
              <LockIcon />
              <input type={showPassword ? "text" : "password"} id="password" autoComplete="current-password" placeholder="Your password"
                value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="au-peekbtn" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>
                <EyeIcon />
              </button>
            </div>
            {passError && <p className="au-err" role="alert">Enter your password.</p>}
          </div>

          <button type="button" className="au-forgot" onClick={handleForgotPassword}>
            {resetting ? <><Spinner /> Sending reset email...</> : "Forgot password?"}
          </button>

          <button type="submit" className="au-btn au-navy" disabled={loading}>
            {loading && <Spinner />}
            {btnText}
          </button>

          {(noticeLead || noticeRest) && (
            <div className={"au-notice" + (noticeOk ? " ok" : "")} role="status">
              {noticeLead && <b>{noticeLead} </b>}
              {noticeRest}
            </div>
          )}
        </form>

        <div className="au-or">or</div>
        <Link className="au-btn au-ghost au-join" to="/join">Join the board free</Link>
      </div>
    </AuthShell>
  );
}

export default SignIn;
