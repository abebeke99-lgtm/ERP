import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Link } from "react-router-dom";
import Alert from "../components/common/Alert";
import { api, getApiError } from "../services/api.ts";

const forgotSchema = z.object({ email: z.email("Enter a valid email address.").max(254) });
const GENERIC_SUCCESS_MESSAGE = "If the account exists, reset instructions will be emailed when delivery is available. If no email arrives, contact your system administrator.";

export default function ForgotPasswordPage() {
  const { register, handleSubmit } = useForm<{ email: string }>({ defaultValues: { email: "" } });
  const [notice, setNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(values: { email: string }) {
    const result = forgotSchema.safeParse(values);
    if (!result.success) {
      setNotice({ type: "error", message: result.error.issues[0]?.message || "Enter a valid email address." });
      return;
    }
    const normalizedEmail = values.email.trim();

    setSubmitting(true);
    setNotice(null);
    try {
      const { data } = await api.post("/auth/forgot-password", { email: normalizedEmail });
      setNotice({ type: "success", message: data.message || GENERIC_SUCCESS_MESSAGE });
    } catch (error) {
      setNotice({ type: "error", message: getApiError(error) });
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
        <h1 className="mt-7 text-2xl font-bold tracking-tight text-slate-900">Forgot your password?</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Enter your account email address and we’ll send password reset instructions if an account matches.
        </p>

        {notice && <div className="mt-5"><Alert variant={notice.type}>{notice.message}</Alert></div>}

        <form className="mt-6 space-y-4" noValidate onSubmit={handleSubmit(submit)}>
          <label className="field-label" htmlFor="forgot-password-email">
            Email address
            <input
              id="forgot-password-email"
              autoComplete="email"
              className="form-input"
              maxLength={254}
              required
              type="email"
              {...register("email")}
            />
          </label>
          <button className="primary-button w-full" disabled={submitting} type="submit">
            {submitting && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
            {submitting ? "Sending…" : "Send reset instructions"}
          </button>
        </form>

        <Link className="mt-5 inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 hover:text-brand-900 hover:underline" to="/login">
          Back to Login
        </Link>
      </section>
    </main>
  );
}
