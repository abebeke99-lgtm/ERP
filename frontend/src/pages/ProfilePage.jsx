import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "../components/common/Alert.jsx";
import Badge from "../components/common/Badge.jsx";
import PageHeader from "../components/common/PageHeader.jsx";
import FeedbackMessage from "../components/FeedbackMessage.jsx";
import Icon from "../components/Icon.jsx";
import Loader from "../components/Loader.jsx";
import { api, getApiError } from "../services/api.ts";
import { useAuth } from "../context/AuthContext.jsx";
import { isValidPassword, PASSWORD_POLICY_MESSAGE } from "../services/passwordPolicy.js";

function initials(user) {
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.username || user?.email || "U";
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("");
}

export default function ProfilePage() {
  const { user, refreshProfile, changePassword } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [preferences, setPreferences] = useState({ emailEnabled: true, taskEnabled: true, securityEnabled: true });

  useEffect(() => {
    let active = true;
    Promise.all([
      refreshProfile(),
      api.get("/auth/notification-preferences")
    ]).then(([, preferenceResponse]) => {
      if (active) setPreferences(preferenceResponse.data.preference);
    }).catch((requestError) => {
      if (active) setError(getApiError(requestError));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  async function handleChangePassword(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!isValidPassword(newPassword)) {
      setError(PASSWORD_POLICY_MESSAGE);
      return;
    }
    setSubmitting(true);
    try {
      const result = await changePassword({ currentPassword, newPassword });
      navigate("/login", { replace: true, state: { notice: result.message } });
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  async function savePreferences(nextPreferences) {
    setError("");
    setNotice("");
    try {
      const { data } = await api.put("/auth/notification-preferences", nextPreferences);
      setPreferences(data.preference);
      setNotice("Notification preferences updated.");
    } catch (requestError) { setError(getApiError(requestError)); }
  }

  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.username || user?.email || "Your account";
  const passwordType = showPasswords ? "text" : "password";

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        description="Review your account details and update your password. Changing your password signs out all active sessions."
        eyebrow="Account"
        title="Profile and security"
      />
      {loading ? (
        <Loader label="Loading your profile…" />
      ) : (
        <>
          {error && <FeedbackMessage>{error}</FeedbackMessage>}
          {notice && <Alert variant="success">{notice}</Alert>}

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <section className="surface-card overflow-hidden" aria-labelledby="profile-summary-title">
              <div className="bg-gradient-to-br from-brand-500 to-brand-700 px-5 py-6 text-white sm:px-6">
                <div className="flex items-center gap-4">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 text-lg font-bold ring-1 ring-white/30">{initials(user)}</span>
                  <div className="min-w-0">
                    <h2 id="profile-summary-title" className="truncate text-lg font-bold">{displayName}</h2>
                    <p className="mt-0.5 truncate text-sm text-brand-50">{user.email}</p>
                  </div>
                </div>
              </div>
              <dl className="grid gap-4 px-5 py-5 text-sm sm:grid-cols-2 sm:px-6">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Username</dt>
                  <dd className="mt-1 break-words font-medium text-slate-800">{user.username || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Email</dt>
                  <dd className="mt-1 break-words font-medium text-slate-800">{user.email || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Role</dt>
                  <dd className="mt-1"><Badge tone="info">{user.role?.name || "—"}</Badge></dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Status</dt>
                  <dd className="mt-1"><Badge tone={user.status === "active" ? "success" : "neutral"}><span className="capitalize">{user.status}</span></Badge></dd>
                </div>
              </dl>
            </section>

            <section className="surface-card p-5 sm:p-6" aria-labelledby="change-password-title">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-600"><Icon className="h-4 w-4" name="security" /></span>
                <div>
                  <h2 id="change-password-title" className="text-lg font-semibold tracking-tight text-slate-900">Change password</h2>
                  <p className="text-xs text-slate-500">All other sessions will be signed out.</p>
                </div>
              </div>

              <form className="mt-5 space-y-4" onSubmit={handleChangePassword}>
                <label className="field-label" htmlFor="profile-current-password">
                  Current password<span className="ml-1 text-red-600" aria-hidden="true">*</span>
                  <input
                    id="profile-current-password"
                    autoComplete="current-password"
                    className="form-input"
                    maxLength={72}
                    required
                    type={passwordType}
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                  />
                </label>
                <label className="field-label" htmlFor="profile-new-password">
                  New password<span className="ml-1 text-red-600" aria-hidden="true">*</span>
                  <input
                    id="profile-new-password"
                    autoComplete="new-password"
                    className="form-input"
                    maxLength={12}
                    minLength={6}
                    onInvalid={(event) => event.currentTarget.setCustomValidity(PASSWORD_POLICY_MESSAGE)}
                    required
                    type={passwordType}
                    value={newPassword}
                    onChange={(event) => {
                      event.currentTarget.setCustomValidity("");
                      setNewPassword(event.target.value);
                    }}
                  />
                </label>
                <p className="text-xs leading-5 text-slate-500">{PASSWORD_POLICY_MESSAGE}</p>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                    aria-pressed={showPasswords}
                    onClick={() => setShowPasswords((visible) => !visible)}
                  >
                    <Icon className="h-3.5 w-3.5" name="security" />
                    {showPasswords ? "Hide passwords" : "Show passwords"}
                  </button>
                  <button className="primary-button" disabled={submitting} type="submit">
                    {submitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
                    {submitting ? "Updating…" : "Update password"}
                  </button>
                </div>
              </form>
            </section>
          </div>

          <section className="surface-card p-5 sm:p-6" aria-labelledby="notification-preferences-title">
            <h2 id="notification-preferences-title" className="text-lg font-semibold text-slate-900">Notification preferences</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[['emailEnabled','Email notifications'],['taskEnabled','Task notifications'],['securityEnabled','Security notifications']].map(([key,label]) => (
                <label className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm text-slate-700" key={key}>
                  <input type="checkbox" checked={preferences[key]} onChange={(event) => savePreferences({ ...preferences, [key]: event.target.checked })} />
                  {label}
                </label>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
