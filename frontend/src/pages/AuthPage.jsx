import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Alert from "../components/common/Alert.jsx";
import PasswordInput from "../components/common/PasswordInput.jsx";
import Icon from "../components/Icon.jsx";
<<<<<<< HEAD
import { api, getApiError } from "../services/api.ts";
import { useAuth } from "../context/AuthContext.jsx";
import { canAccess, getDashboardPath } from "../config/rolePermissions.js";
=======
import { useAuth } from "../context/AuthContext.jsx";
import { canAccess, getDashboardPath } from "../config/rolePermissions.js";
import { getApiError } from "../services/api.ts";
>>>>>>> a6ea6a1 (Update Smart ERP System)
import {
  isStrongRegistrationPassword,
  REGISTRATION_PASSWORD_POLICY_MESSAGE
} from "../services/passwordPolicy.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{2,31}$/;

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { login, register, user, isInitializing } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  useEffect(() => {
    if (!isInitializing && user) {
      navigate(user.mustChangePassword ? "/change-password" : getDashboardPath(user) || "/dashboard", { replace: true });
    }
  }, [isInitializing, navigate, user]);

  async function handleForgotPassword() {
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError("Enter your account email address, then choose Forgot password.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await api.post("/auth/forgot-password", { email });
      setForgotSent(true);
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setSubmitting(false); }
  }

  useEffect(() => {
    if (!isInitializing && user) {
      navigate(user.mustChangePassword ? "/change-password" : getDashboardPath(user) || "/dashboard", { replace: true });
    }
  }, [isInitializing, navigate, user]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isInitializing) return;
    setError("");
    if (isRegister && !isStrongRegistrationPassword(password)) {
      setError(REGISTRATION_PASSWORD_POLICY_MESSAGE);
      return;
    }
    if (isRegister && !fullName.trim()) {
      setError("Enter your full name.");
      return;
    }
    if (!isRegister) {
      const loginIdentifier = email.trim();
      if (!(EMAIL_PATTERN.test(loginIdentifier) || USERNAME_PATTERN.test(loginIdentifier))) {
        setError("Enter a valid email address or username.");
        return;
      }
    }
    if (isRegister && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (isRegister) {
      const phoneDigits = phone.replace(/\D/g, "");
      if (!/^\+?[0-9().\-\s]+$/.test(phone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
        setError("Enter a valid phone number.");
        return;
      }
    }
    setSubmitting(true);

    try {
      if (isRegister) {
        const [firstName = "", ...lastNameParts] = fullName.trim().split(/\s+/).filter(Boolean);
        await register({ firstName, lastName: lastNameParts.join(" "), email: email.trim(), phone: phone.trim(), password });
        navigate("/login", { replace: true, state: { success: "Your account was created successfully. Sign in to continue." } });
      } else {
        const signedInUser = await login({ email: email.trim(), password });
        if (signedInUser.mustChangePassword) {
          navigate("/change-password", { replace: true });
          return;
        }
        const requestedPath = location.state?.from;
        const returnTo = typeof requestedPath === "string" && canAccess(signedInUser, requestedPath)
          ? requestedPath
          : null;
        navigate(
          returnTo || getDashboardPath(signedInUser) || "/dashboard",
          { replace: true }
        );
      }
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
<<<<<<< HEAD
    <main className="relative flex min-h-screen flex-col items-center overflow-hidden bg-slate-50 px-4 py-6 sm:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-brand-50 via-white to-slate-100" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 -z-10 h-80 w-80 rounded-full bg-brand-100/70 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-32 -z-10 h-96 w-96 rounded-full bg-brand-100/50 blur-3xl" />

      <div className="mb-6 w-full max-w-md">
        <Link
          className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-slate-700 transition hover:bg-white/70 hover:text-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
          to="/"
        >
          <Icon name="home" className="h-4 w-4" />
          Back to Home
        </Link>
      </div>

      <section className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card-hover">
        <div aria-hidden="true" className="h-1.5 w-full bg-gradient-to-r from-brand-500 via-brand-600 to-brand-700" />
        <div className="p-6 sm:p-8">
          <Link
            to="/"
            className="inline-flex items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500"
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-bold text-white shadow-sm">S</span>
            <span>
              <span className="block font-bold tracking-tight text-slate-900">Smart ERP System</span>
              <span className="block text-xs text-slate-500">Secure business workspace</span>
            </span>
          </Link>

          <h1 className="mt-7 text-2xl font-bold tracking-tight text-slate-900">
            {isRegister ? "Create your account" : "Sign in to your account"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {isRegister ? "New accounts are assigned the Employee role." : "Use your registered email address or username."}
          </p>
=======
    <main className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative isolate hidden overflow-hidden bg-navy-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(40rem_28rem_at_90%_0%,rgba(11,127,199,0.55),transparent),radial-gradient(30rem_24rem_at_0%_100%,rgba(72,180,228,0.25),transparent)]" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-[0.06] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:44px_44px]" />
        <Link className="inline-flex items-center gap-3" to="/">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 text-lg font-bold shadow-lg shadow-brand-500/30">S</span>
          <span className="text-xl font-extrabold tracking-tight">Smart<span className="text-brand-300">ERP</span></span>
        </Link>
        <div className="max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            {isRegister ? "Join your organization's workspace." : "Welcome back to your workspace."}
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-300">One secure place for finance, HR and payroll, inventory, procurement and sales, with access shaped by your role.</p>
          <ul className="mt-8 space-y-4 text-sm text-slate-200">
            {[["shield", "Role-based access control"], ["database", "One connected source of truth"], ["reports", "Audit trail and reports"]].map(([icon, label]) => (
              <li className="flex items-center gap-3" key={label}>
                <span className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/5 text-brand-200"><Icon className="h-[18px] w-[18px]" name={icon} /></span>{label}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-slate-400">© {new Date().getFullYear()} Smart ERP</p>
      </aside>

      <section className="relative flex flex-col justify-center bg-gradient-to-br from-white via-white to-brand-50/60 px-4 py-8 sm:px-10">
        <div className="mx-auto w-full max-w-md">
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-brand-700" to="/">
            <Icon name="home" className="h-4 w-4" /> Back to Home
          </Link>
          <div className="mt-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
            <Link className="inline-flex items-center gap-3 lg:hidden" to="/">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-bold text-white shadow-sm">S</span>
              <span className="font-extrabold tracking-tight text-slate-900">Smart<span className="text-brand-600">ERP</span></span>
            </Link>
          <h1 className="mt-8 text-3xl font-extrabold tracking-tight text-slate-900">
            {isRegister ? "Create your account" : "Sign in to your account"}
          </h1>
          {!isRegister && (
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Use your registered email address or demo username.
            </p>
          )}
>>>>>>> a6ea6a1 (Update Smart ERP System)

          {location.state?.notice && (
            <div className="mt-4">
              <Alert variant="warning">{location.state.notice}</Alert>
            </div>
          )}
          {location.state?.success && (
            <div className="mt-4">
              <Alert variant="success">{location.state.success}</Alert>
            </div>
          )}

          <form className="mt-6 space-y-4" noValidate={false} onSubmit={handleSubmit}>
            {isRegister ? (
              <>
                <label className="field-label" htmlFor="auth-full-name">
                  Full name<span className="ml-1 text-red-600" aria-hidden="true">*</span>
                  <input
                    id="auth-full-name"
                    autoComplete="name"
                    className="form-input"
                    maxLength={161}
                    required
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                  />
                </label>
                <label className="field-label" htmlFor="auth-email">
                  Email<span className="ml-1 text-red-600" aria-hidden="true">*</span>
                  <input
                    id="auth-email"
                    autoComplete="email"
                    className="form-input"
                    maxLength={254}
                    required
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
                <label className="field-label" htmlFor="auth-phone">
                  Phone number<span className="ml-1 text-red-600" aria-hidden="true">*</span>
                  <input
                    id="auth-phone"
                    autoComplete="tel"
                    className="form-input"
                    maxLength={40}
                    required
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                  />
                </label>
<<<<<<< HEAD
                <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
                  <Icon name="roles" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  <span>
                    Assigned role: <span className="font-semibold text-slate-800">Employee</span>{" "}
                    <span className="text-xs text-slate-500">(set by the server)</span>
                  </span>
                </div>
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
              </>
            ) : (
              <label className="field-label" htmlFor="auth-identifier">
                Email or username<span className="ml-1 text-red-600" aria-hidden="true">*</span>
                <input
                  id="auth-identifier"
                  autoComplete="username"
                  className="form-input"
                  maxLength={254}
                  placeholder="Email or username"
                  required
                  type="text"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>
            )}

            <div>
              <label className="field-label" htmlFor="auth-password">
                Password{isRegister && <span className="ml-1 text-red-600" aria-hidden="true">*</span>}
              </label>
<<<<<<< HEAD
              <div className="mt-1.5 flex">
                <input
                  id="auth-password"
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  className="form-input !mt-0 rounded-r-none"
                  maxLength={isRegister ? 12 : 72}
                  minLength={isRegister ? 8 : undefined}
                  onInvalid={isRegister ? (event) => event.currentTarget.setCustomValidity(REGISTRATION_PASSWORD_POLICY_MESSAGE) : undefined}
                  onChange={(event) => {
                    event.currentTarget.setCustomValidity("");
                    setPassword(event.target.value);
                  }}
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                />
                <button
                  type="button"
                  aria-controls="auth-password"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="inline-flex min-w-14 items-center justify-center rounded-r-lg border border-l-0 border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-brand-500"
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
=======
              <PasswordInput
                id="auth-password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                maxLength={isRegister ? 12 : 72}
                minLength={isRegister ? 8 : undefined}
                onInvalid={isRegister ? (event) => event.currentTarget.setCustomValidity(REGISTRATION_PASSWORD_POLICY_MESSAGE) : undefined}
                onChange={(event) => {
                  event.currentTarget.setCustomValidity("");
                  setPassword(event.target.value);
                }}
                required
                value={password}
              />
              {!isRegister && (
                <div className="mt-2 flex justify-end">
                  <Link className="rounded text-sm font-semibold text-brand-700 hover:text-brand-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" to="/forgot-password">
                    Forgot Password?
                  </Link>
                </div>
              )}
>>>>>>> a6ea6a1 (Update Smart ERP System)
            </div>

            {isRegister && (
              <>
                <label className="field-label" htmlFor="auth-confirm-password">
                  Confirm password<span className="ml-1 text-red-600" aria-hidden="true">*</span>
                  <PasswordInput
                    id="auth-confirm-password"
                    autoComplete="new-password"
<<<<<<< HEAD
                    className="form-input"
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
                    maxLength={12}
                    minLength={8}
                    onInvalid={(event) => event.currentTarget.setCustomValidity(REGISTRATION_PASSWORD_POLICY_MESSAGE)}
                    onChange={(event) => {
                      event.currentTarget.setCustomValidity("");
                      setConfirmPassword(event.target.value);
                    }}
                    required
                    value={confirmPassword}
                  />
                </label>
<<<<<<< HEAD
                <p className="text-xs leading-5 text-slate-500">
                  {REGISTRATION_PASSWORD_POLICY_MESSAGE}
                </p>
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
              </>
            )}

            {error && <Alert variant="error" title={isRegister ? "Could not create account" : "Could not sign in"}>{error}</Alert>}

<<<<<<< HEAD
            {forgotSent && <Alert variant="success" title="Reset prepared">If the account exists, password reset instructions have been prepared.</Alert>}
            {!isRegister && (
              <button className="text-sm font-medium text-brand-700 hover:underline" type="button" onClick={handleForgotPassword} disabled={submitting || isInitializing}>Forgot password</button>
            )}
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
            <button className="primary-button w-full" disabled={submitting || isInitializing} type="submit">
              {(submitting || isInitializing) && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
              {isInitializing ? "Checking session…" : submitting ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
            </button>
          </form>

<<<<<<< HEAD
          <p className="mt-6 text-center text-sm text-slate-600">
            {isRegister ? "Already have an account?" : "Need an account?"}{" "}
            <Link className="font-semibold text-brand-700 hover:text-brand-800 hover:underline" to={isRegister ? "/login" : "/register"}>
              {isRegister ? "Sign in" : "Register"}
            </Link>
          </p>

=======
            <p className="mt-6 text-center text-sm text-slate-600">
              {isRegister ? "Already have an account?" : "Need an account?"}{" "}
              <Link className="font-semibold text-brand-700 hover:text-brand-800 hover:underline" to={isRegister ? "/login" : "/register"}>
                {isRegister ? "Sign in" : "Register"}
              </Link>
            </p>
          </div>
>>>>>>> a6ea6a1 (Update Smart ERP System)
        </div>
      </section>
    </main>
  );
}
