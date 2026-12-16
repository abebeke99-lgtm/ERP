import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Alert from "../components/common/Alert.jsx";
import { api, getApiError } from "../services/api.ts";
import { isValidPassword, PASSWORD_POLICY_MESSAGE } from "../services/passwordPolicy.js";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [notice, setNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);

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
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-card-hover sm:p-8">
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
      </section>
    </main>
  );
}
