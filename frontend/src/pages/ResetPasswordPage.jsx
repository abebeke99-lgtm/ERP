import { useState } from "react";
<<<<<<< HEAD
import { useNavigate, useSearchParams } from "react-router-dom";
import Alert from "../components/common/Alert.jsx";
=======
import { Link, useSearchParams } from "react-router-dom";
import Alert from "../components/common/Alert.jsx";
import PasswordInput from "../components/common/PasswordInput.jsx";
>>>>>>> a6ea6a1 (Update Smart ERP System)
import { api, getApiError } from "../services/api.ts";
import { isValidPassword, PASSWORD_POLICY_MESSAGE } from "../services/passwordPolicy.js";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
<<<<<<< HEAD
  const navigate = useNavigate();
=======
  const token = params.get("token") || "";
>>>>>>> a6ea6a1 (Update Smart ERP System)
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [notice, setNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);
<<<<<<< HEAD

  async function submit(event) {
    event.preventDefault();
    if (!isValidPassword(newPassword)) { setNotice({ type: "error", message: PASSWORD_POLICY_MESSAGE }); return; }
    if (newPassword !== confirmPassword) { setNotice({ type: "error", message: "Passwords do not match." }); return; }
    setSubmitting(true);
    setNotice(null);
    try {
      const { data } = await api.post("/auth/reset-password", { token: params.get("token") || "", newPassword });
      navigate("/login", { replace: true, state: { notice: data.message } });
    } catch (error) { setNotice({ type: "error", message: getApiError(error) }); }
    finally { setSubmitting(false); }
=======
  const [complete, setComplete] = useState(false);
  const [showNewLink, setShowNewLink] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!token) {
      setNotice({ type: "error", message: "This password reset link is incomplete. Request a new reset link." });
      return;
    }
    if (!isValidPassword(newPassword)) {
      setNotice({ type: "error", message: PASSWORD_POLICY_MESSAGE });
      return;
    }
    if (newPassword !== confirmPassword) {
      setNotice({ type: "error", message: "Passwords do not match." });
      return;
    }

    setSubmitting(true);
    setNotice(null);
    try {
      const { data } = await api.post("/auth/reset-password", { token, newPassword });
      setNotice({ type: "success", message: data.message });
      setNewPassword("");
      setConfirmPassword("");
      setComplete(true);
    } catch (error) {
      setNotice({ type: "error", message: getApiError(error) });
      setShowNewLink(true);
    } finally {
      setSubmitting(false);
    }
>>>>>>> a6ea6a1 (Update Smart ERP System)
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-card-hover sm:p-8">
<<<<<<< HEAD
        <h1 className="text-2xl font-bold text-slate-900">Reset password</h1>
        <p className="mt-2 text-sm text-slate-600">{PASSWORD_POLICY_MESSAGE}</p>
        {notice && <div className="mt-4"><Alert variant={notice.type}>{notice.message}</Alert></div>}
        <form className="mt-6 space-y-4" onSubmit={submit}>
          <label className="field-label" htmlFor="reset-password">
            New password
            <input id="reset-password" className="form-input" type="password" autoComplete="new-password" required minLength={6} maxLength={12} onInvalid={(event) => event.currentTarget.setCustomValidity(PASSWORD_POLICY_MESSAGE)} value={newPassword} onChange={(event) => { event.currentTarget.setCustomValidity(""); setNewPassword(event.target.value); }} />
          </label>
          <label className="field-label" htmlFor="reset-confirm">
            Confirm password
            <input id="reset-confirm" className="form-input" type="password" autoComplete="new-password" required minLength={6} maxLength={12} onInvalid={(event) => event.currentTarget.setCustomValidity(PASSWORD_POLICY_MESSAGE)} value={confirmPassword} onChange={(event) => { event.currentTarget.setCustomValidity(""); setConfirmPassword(event.target.value); }} />
          </label>
          <button className="primary-button w-full" disabled={submitting} type="submit">{submitting ? "Resetting…" : "Reset password"}</button>
        </form>
=======
        <Link className="inline-flex items-center gap-2 rounded-lg text-lg font-extrabold tracking-tight text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" to="/">
          <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm">S</span>
          <span>Smart<span className="text-brand-600">ERP</span></span>
        </Link>
        <h1 className="mt-7 text-2xl font-bold tracking-tight text-slate-900">Reset password</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{PASSWORD_POLICY_MESSAGE}</p>

        {!token && (
          <div className="mt-5">
            <Alert variant="error">This password reset link is incomplete. Request a new reset link.</Alert>
          </div>
        )}
        {notice && <div className="mt-5"><Alert variant={notice.type}>{notice.message}</Alert></div>}

        {token && !complete && (
          <form className="mt-6 space-y-4" onSubmit={submit}>
            <label className="field-label" htmlFor="reset-password">
              New password
              <PasswordInput
                id="reset-password"
                autoComplete="new-password"
                required
                minLength={6}
                maxLength={12}
                onInvalid={(event) => event.currentTarget.setCustomValidity(PASSWORD_POLICY_MESSAGE)}
                value={newPassword}
                onChange={(event) => {
                  event.currentTarget.setCustomValidity("");
                  setNewPassword(event.target.value);
                }}
              />
            </label>
            <label className="field-label" htmlFor="reset-confirm">
              Confirm password
              <PasswordInput
                id="reset-confirm"
                autoComplete="new-password"
                required
                minLength={6}
                maxLength={12}
                onInvalid={(event) => event.currentTarget.setCustomValidity(PASSWORD_POLICY_MESSAGE)}
                value={confirmPassword}
                onChange={(event) => {
                  event.currentTarget.setCustomValidity("");
                  setConfirmPassword(event.target.value);
                }}
              />
            </label>
            <button className="primary-button w-full" disabled={submitting} type="submit">
              {submitting && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {submitting ? "Resetting…" : "Reset Password"}
            </button>
          </form>
        )}

        {(complete || !token || showNewLink) && (
          <Link className="mt-5 inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 hover:text-brand-900 hover:underline" to="/forgot-password">
            Request a new reset link
          </Link>
        )}
        <div>
          <Link className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-slate-600 hover:text-slate-900 hover:underline" to="/login">
            Back to Login
          </Link>
        </div>
>>>>>>> a6ea6a1 (Update Smart ERP System)
      </section>
    </main>
  );
}
