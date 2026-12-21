import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Link, useSearchParams } from "react-router-dom";
import Alert from "../components/common/Alert";
import PasswordInput from "../components/common/PasswordInput";
import { api, getApiError } from "../services/api.ts";
import { isValidPassword, PASSWORD_POLICY_MESSAGE } from "../services/passwordPolicy.js";

const resetSchema = z.object({
  newPassword: z.string().min(6, "Enter a valid new password."),
  confirmPassword: z.string().min(1, "Confirm your new password.")
}).refine((values) => values.newPassword === values.confirmPassword, { message: "Passwords do not match.", path: ["confirmPassword"] });

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const { register, handleSubmit, reset } = useForm<{ newPassword: string; confirmPassword: string }>({ defaultValues: { newPassword: "", confirmPassword: "" } });
  const [notice, setNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [complete, setComplete] = useState(false);
  const [showNewLink, setShowNewLink] = useState(false);

  async function submit(values: { newPassword: string; confirmPassword: string }) {
    if (!token) {
      setNotice({ type: "error", message: "This password reset link is incomplete. Request a new reset link." });
      return;
    }
    const parsed = resetSchema.safeParse(values);
    if (!parsed.success) {
      setNotice({ type: "error", message: parsed.error.issues[0]?.message || "Check your password values." });
      return;
    }
    if (!isValidPassword(parsed.data.newPassword)) {
      setNotice({ type: "error", message: PASSWORD_POLICY_MESSAGE });
      return;
    }
    if (parsed.data.newPassword !== parsed.data.confirmPassword) {
      setNotice({ type: "error", message: "Passwords do not match." });
      return;
    }

    setSubmitting(true);
    setNotice(null);
    try {
      const { data } = await api.post("/auth/reset-password", { token, newPassword: parsed.data.newPassword });
      setNotice({ type: "success", message: data.message });
      reset();
      setComplete(true);
    } catch (error) {
      setNotice({ type: "error", message: getApiError(error) });
      setShowNewLink(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-card-hover sm:p-8">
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
          <form className="mt-6 space-y-4" onSubmit={handleSubmit(submit)}>
            <label className="field-label" htmlFor="reset-password">
              New password
              <PasswordInput
                id="reset-password"
                autoComplete="new-password"
                required
                minLength={6}
                maxLength={12}
                onInvalid={(event) => event.currentTarget.setCustomValidity(PASSWORD_POLICY_MESSAGE)}
                {...register("newPassword")}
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
                {...register("confirmPassword")}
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
      </section>
    </main>
  );
}
