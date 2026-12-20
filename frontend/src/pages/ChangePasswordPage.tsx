import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Alert from "../components/common/Alert";
import PasswordInput from "../components/common/PasswordInput";
import { useAuth } from "../context/AuthContext";
import { getProfilePath } from "../config/rolePermissions.js";
import { getApiError } from "../services/api.ts";
import { isValidPassword, PASSWORD_POLICY_MESSAGE } from "../services/passwordPolicy.js";

export default function ChangePasswordPage() {
  const { changePassword, user } = useAuth();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (!isValidPassword(newPassword)) {
      setError(PASSWORD_POLICY_MESSAGE);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await changePassword({ newPassword });
      navigate("/login", {
        replace: true,
        state: { notice: "Password changed. Sign in with your new password." }
      });
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  if (!user?.mustChangePassword) {
    return <Navigate to={getProfilePath(user) || "/login"} replace />;
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-card-hover sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Change your password</h1>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="new-password">
            New password
            <PasswordInput id="new-password" autoComplete="new-password" required minLength={6} maxLength={12} onInvalid={(event) => event.currentTarget.setCustomValidity(PASSWORD_POLICY_MESSAGE)} value={newPassword} onChange={(event) => { event.currentTarget.setCustomValidity(""); setNewPassword(event.target.value); }} />
            <span className="mt-1 block text-xs font-normal text-slate-500">{PASSWORD_POLICY_MESSAGE}</span>
          </label>
          <label className="field-label" htmlFor="confirm-new-password">
            Confirm new password
            <PasswordInput id="confirm-new-password" autoComplete="new-password" required minLength={6} maxLength={12} onInvalid={(event) => event.currentTarget.setCustomValidity(PASSWORD_POLICY_MESSAGE)} value={confirmPassword} onChange={(event) => { event.currentTarget.setCustomValidity(""); setConfirmPassword(event.target.value); }} />
          </label>
          {error && <Alert variant="error" title="Could not change password">{error}</Alert>}
          <button className="primary-button w-full" type="submit" disabled={submitting}>
            {submitting ? "Updating password…" : "Change password"}
          </button>
        </form>
      </section>
    </main>
  );
}
