import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Navigate, useNavigate } from "react-router-dom";
import Alert from "../components/common/Alert";
import PasswordInput from "../components/common/PasswordInput";
import { useAuth } from "../context/AuthContext";
import { getProfilePath } from "../config/rolePermissions.js";
import { getApiError } from "../services/api.ts";
import { isValidPassword, PASSWORD_POLICY_MESSAGE } from "../services/passwordPolicy.js";

const changePasswordSchema = z.object({
  newPassword: z.string().min(6, "Enter a valid new password."),
  confirmPassword: z.string().min(1, "Confirm your new password.")
}).refine((values) => values.newPassword === values.confirmPassword, { message: "New passwords do not match.", path: ["confirmPassword"] });

export default function ChangePasswordPage() {
  const { changePassword, user } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit } = useForm<{ newPassword: string; confirmPassword: string }>({ defaultValues: { newPassword: "", confirmPassword: "" } });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(values: { newPassword: string; confirmPassword: string }) {
    setError("");
    const parsed = changePasswordSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Check your password values.");
      return;
    }
    if (!isValidPassword(parsed.data.newPassword)) {
      setError(PASSWORD_POLICY_MESSAGE);
      return;
    }
    if (parsed.data.newPassword !== parsed.data.confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await changePassword({ newPassword: parsed.data.newPassword });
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
        <form className="mt-6 space-y-4" onSubmit={handleSubmit(submit)}>
          <label className="field-label" htmlFor="new-password">
            New password
            <PasswordInput id="new-password" autoComplete="new-password" required minLength={6} maxLength={12} {...register("newPassword")} />
            <span className="mt-1 block text-xs font-normal text-slate-500">{PASSWORD_POLICY_MESSAGE}</span>
          </label>
          <label className="field-label" htmlFor="confirm-new-password">
            Confirm new password
            <PasswordInput id="confirm-new-password" autoComplete="new-password" required minLength={6} maxLength={12} {...register("confirmPassword")} />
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
