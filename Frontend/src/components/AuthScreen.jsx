import { useState } from "react"
import { useAuth } from "../context/auth.js"
import Icon from "./Icons.jsx"

export default function AuthScreen() {
  const { signIn, register, sessionIssue, clearSessionIssue } = useAuth()
  const [mode, setMode] = useState("login")
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" })
  const [error, setError] = useState(sessionIssue)
  const [busy, setBusy] = useState(false)

  function changeMode(nextMode) {
    setMode(nextMode)
    setError("")
    clearSessionIssue()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError("")
    if (mode === "register" && form.password !== form.confirmPassword) {
      setError("Your passwords do not match.")
      return
    }
    if (mode === "register" && form.password.length < 8) {
      setError("Your password must be at least 8 characters.")
      return
    }
    setBusy(true)
    try {
      if (mode === "login") {
        await signIn({ email: form.email, password: form.password })
      } else {
        await register({ name: form.name, email: form.email, password: form.password })
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="auth-story__top">
          <div className="brand brand--light">
            <span className="brand-mark"><Icon name="spark" size={19} /></span>
            <span>careflow<span className="brand-period">.</span></span>
          </div>
          <span className="story-label"><span className="online-dot" /> YOUR CARE, IN GOOD HANDS</span>
        </div>
        <div className="story-copy">
          <span className="eyebrow eyebrow--light">CARE THAT FITS YOUR LIFE</span>
          <h1>A healthier you<br />starts <em>right here.</em></h1>
          <p>Thoughtful care, trusted doctors, and a little more ease in every day.</p>
        </div>
        <div className="story-visual" aria-hidden="true">
          <div className="visual-orbit visual-orbit--one" />
          <div className="visual-orbit visual-orbit--two" />
          <div className="visual-cross">+</div>
          <div className="doctor-portrait">
            <div className="portrait-hair" />
            <div className="portrait-face">
              <span className="portrait-eye portrait-eye--left" />
              <span className="portrait-eye portrait-eye--right" />
              <span className="portrait-smile" />
            </div>
            <div className="portrait-neck" />
            <div className="portrait-coat"><span className="coat-pocket" /></div>
            <div className="portrait-stethoscope" />
          </div>
          <div className="story-note">
            <span className="note-icon"><Icon name="check" size={17} /></span>
            <span><strong>Care, made simple</strong><small>Appointments that work for you</small></span>
          </div>
          <div className="story-rating"><span>★★★★★</span><strong>Trusted by your community</strong></div>
        </div>
        <div className="auth-story__footer"><span>PERSONALIZED CARE. A BETTER EVERYDAY.</span><span>© 2026 CAREFLOW HEALTH</span></div>
      </section>

      <section className="auth-panel">
        <div className="auth-panel__top">
          <span className="mobile-brand"><span className="brand-mark"><Icon name="spark" size={17} /></span>careflow<span className="brand-period">.</span></span>
          <span className="secure-label"><Icon name="shield" size={16} /> Secure patient portal</span>
        </div>
        <div className="auth-form-wrap">
          <span className="eyebrow">{mode === "login" ? "WELCOME BACK" : "LET'S GET STARTED"}</span>
          <h2>{mode === "login" ? "Good to see you." : "Create your account."}</h2>
          <p className="auth-subtitle">
            {mode === "login" ? "Sign in to pick up where you left off." : "Join us and make your next visit a little easier."}
          </p>
          <div className="auth-tabs" role="tablist" aria-label="Account options">
            <button type="button" className={mode === "login" ? "is-selected" : ""} onClick={() => changeMode("login")}>Sign in</button>
            <button type="button" className={mode === "register" ? "is-selected" : ""} onClick={() => changeMode("register")}>Create account</button>
          </div>
          <form onSubmit={handleSubmit} className="auth-form">
            {mode === "register" && (
              <label className="field">
                <span>Full name</span>
                <div className="input-wrap"><Icon name="user" size={18} /><input autoComplete="name" required maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" /></div>
              </label>
            )}
            <label className="field">
              <span>Email address</span>
              <div className="input-wrap"><Icon name="mail" size={18} /><input type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></div>
            </label>
            <label className="field">
              <span>Password</span>
              <div className="input-wrap"><Icon name="shield" size={18} /><input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 8 characters" /></div>
            </label>
            {mode === "register" && (
              <label className="field">
                <span>Confirm password</span>
                <div className="input-wrap"><Icon name="shield" size={18} /><input type="password" autoComplete="new-password" required value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} placeholder="Enter your password again" /></div>
              </label>
            )}
            {error && <div className="form-alert" role="alert">{error}</div>}
            <button className="button button--primary auth-submit" type="submit" disabled={busy}>
              {busy ? <><span className="button-spinner" /> {mode === "login" ? "Signing you in..." : "Creating account..."}</> : <>{mode === "login" ? "Sign in to your account" : "Create patient account"} <Icon name="arrow" size={18} /></>}
            </button>
          </form>
          <p className="auth-switch">
            {mode === "login" ? "New to Careflow? " : "Already have an account? "}
            <button type="button" onClick={() => changeMode(mode === "login" ? "register" : "login")}>
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>
          <div className="auth-assurance"><Icon name="shield" size={17} /><span>Your information is protected and only shared with your care team.</span></div>
        </div>
        <div className="auth-panel__footer"><span>NEED A HAND? <a href="mailto:support@careflow.health">WE'RE HERE TO HELP</a></span><span>MADE FOR BETTER CARE</span></div>
      </section>
    </main>
  )
}
