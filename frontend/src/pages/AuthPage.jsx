import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Alert from "../components/common/Alert.jsx";
import Icon from "../components/Icon.jsx";
import { getApiError } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { getDashboardPath } from "../config/rolePermissions.js";

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { login, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (isRegister && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);

    try {
      if (isRegister) {
        const [firstName = "", ...lastNameParts] = fullName.trim().split(/\s+/).filter(Boolean);
        const signedInUser = await register({ username, firstName, lastName: lastNameParts.join(" "), email, password });
        navigate(getDashboardPath(signedInUser) || "/dashboard", { replace: true, state: { success: "Your account was created successfully." } });
      } else {
        const signedInUser = await login({ identifier, password });
        if (signedInUser.mustChangePassword) {
          navigate("/change-password", { replace: true });
          return;
        }
        const returnTo = location.state?.from;
        navigate(
          typeof returnTo === "string" && returnTo.startsWith("/")
            ? returnTo
            : getDashboardPath(signedInUser) || "/dashboard",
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
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-slate-50 px-4 py-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-brand-50 via-white to-slate-100" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 -z-10 h-80 w-80 rounded-full bg-brand-100/70 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-32 -z-10 h-96 w-96 rounded-full bg-brand-100/50 blur-3xl" />

      <section className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card-hover">
        <div aria-hidden="true" className="h-1.5 w-full bg-gradient-to-r from-brand-500 via-brand-600 to-brand-700" />
        <div className="p-6 sm:p-8">
          <Link
            to={isRegister ? "/register" : "/login"}
            className="inline-flex items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500"
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-bold text-white shadow-sm">S</span>
            <span>
              <span className="block font-bold tracking-tight text-slate-900">Smart ERP</span>
              <span className="block text-xs text-slate-500">Business workspace</span>
            </span>
          </Link>

          <h1 className="mt-7 text-2xl font-bold tracking-tight text-slate-900">
            {isRegister ? "Create your account" : "Sign in to Smart ERP"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {isRegister ? "New accounts are assigned the Employee role." : "Use your registered email or username."}
          </p>

          {location.state?.notice && (
            <div className="mt-4">
              <Alert variant="warning">{location.state.notice}</Alert>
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
                <label className="field-label" htmlFor="auth-username">
                  Username<span className="ml-1 text-red-600" aria-hidden="true">*</span>
                  <input
                    id="auth-username"
                    autoComplete="username"
                    className="form-input"
                    minLength={3}
                    maxLength={32}
                    pattern="[A-Za-z0-9][A-Za-z0-9_-]{2,31}"
                    required
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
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
                <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
                  <Icon name="roles" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  <span>
                    Assigned role: <span className="font-semibold text-slate-800">Employee</span>{" "}
                    <span className="text-xs text-slate-500">(set by the server)</span>
                  </span>
                </div>
              </>
            ) : (
              <label className="field-label" htmlFor="auth-identifier">
                Email or username<span className="ml-1 text-red-600" aria-hidden="true">*</span>
                <input
                  id="auth-identifier"
                  autoComplete="username"
                  className="form-input"
                  maxLength={254}
                  required
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                />
              </label>
            )}

            <div>
              <label className="field-label" htmlFor="auth-password">
                Password{isRegister && <span className="ml-1 text-red-600" aria-hidden="true">*</span>}
              </label>
              <div className="mt-1.5 flex">
                <input
                  id="auth-password"
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  className="form-input !mt-0 rounded-r-none"
                  maxLength={72}
                  minLength={isRegister ? 12 : undefined}
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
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
            </div>

            {isRegister && (
              <>
                <label className="field-label" htmlFor="auth-confirm-password">
                  Confirm password<span className="ml-1 text-red-600" aria-hidden="true">*</span>
                  <input
                    id="auth-confirm-password"
                    autoComplete="new-password"
                    className="form-input"
                    maxLength={72}
                    minLength={12}
                    required
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                  />
                </label>
                <p className="text-xs leading-5 text-slate-500">
                  Use at least 12 characters with uppercase and lowercase letters, a number, and a symbol.
                </p>
              </>
            )}

            {error && <Alert variant="error" title={isRegister ? "Could not create account" : "Could not sign in"}>{error}</Alert>}

            <button className="primary-button w-full" disabled={submitting} type="submit">
              {submitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
              {submitting ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            {isRegister ? "Already have an account?" : "Need an account?"}{" "}
            <Link className="font-semibold text-brand-700 hover:text-brand-800 hover:underline" to={isRegister ? "/login" : "/register"}>
              {isRegister ? "Sign in" : "Register"}
            </Link>
          </p>

          {!isRegister && (
            <Link
              className="mx-auto mt-4 flex min-h-11 w-fit items-center gap-1.5 rounded px-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
              to="/"
            >
              <Icon className="rotate-180" name="arrow" size={15} />
              Back to Homepage
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}
