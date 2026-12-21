import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import Alert from "../../components/common/Alert";
import Icon from "../../components/Icon";
import InputField from "../../components/common/InputField";
import TextAreaField from "../../components/common/TextAreaField";
import { api, getApiError } from "../../services/api.ts";

const contactItems = [
  { icon: "phone", label: "Phone", value: "0986481821", href: "tel:0986481821" },
  { icon: "mail", label: "Email", value: "abebeke99@gmail.com", href: "mailto:abebeke99@gmail.com" },
  { icon: "pin", label: "Location", value: "Addis Ababa, Ethiopia", href: "https://maps.google.com/?q=Addis+Ababa%2C+Ethiopia" }
];

const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter your full name."),
  email: z.email("Enter a valid email address."),
  phone: z.string().trim().min(7, "Enter a valid phone number."),
  subject: z.string().trim().min(1, "Enter a subject."),
  message: z.string().trim().min(10, "Enter a message of at least 10 characters.")
});

interface ContactValues {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export default function Contact() {
  const [notice, setNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset } = useForm<ContactValues>({ defaultValues: { name: "", email: "", phone: "", subject: "", message: "" } });

  async function submit(values: ContactValues) {
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) {
      setNotice({ type: "error", message: parsed.error.issues[0]?.message || "Check your form values." });
      return;
    }
    setNotice(null);
    setSubmitting(true);
    try {
      const response = await api.post("/contact", parsed.data);
      setNotice({ type: "success", message: response.data.message });
      reset();
    } catch (error) {
      setNotice({ type: "error", message: getApiError(error) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main id="main-content">
      <section className="mx-auto grid max-w-7xl gap-9 px-4 py-12 sm:px-6 md:grid-cols-[0.8fr_1.2fr] md:gap-12 md:py-16 lg:px-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Get in touch</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">We&apos;re here to help.</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">Use the contact details below or send a message to the Smart ERP team.</p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2 md:grid-cols-1">
            {contactItems.map((item) => (
              <a className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card-hover" href={item.href} key={item.label} rel={item.href.startsWith("https:") ? "noreferrer" : undefined} target={item.href.startsWith("https:") ? "_blank" : undefined}>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
                  <Icon name={item.icon} className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-medium text-slate-500">{item.label}</span>
                  <span className="mt-1 block break-words text-sm font-semibold text-slate-900">{item.value}</span>
                </span>
              </a>
            ))}
          </div>
        </div>
        <form className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8" onSubmit={handleSubmit(submit)}>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Send a message</h2>
          <p className="mt-2 text-sm text-slate-600">Required fields are marked with an asterisk.</p>
          {notice && (
            <div className="mt-4" role={notice.type === "error" ? "alert" : "status"}>
              <Alert variant={notice.type}>{notice.message}</Alert>
            </div>
          )}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <InputField autoComplete="name" id="contact-name" label="Full name" maxLength={120} {...register("name")} placeholder="Your full name" required />
            <InputField autoComplete="email" id="contact-email" label="Email address" maxLength={254} {...register("email")} placeholder="you@example.com" required type="email" />
            <InputField autoComplete="tel" id="contact-phone" label="Phone number" maxLength={30} {...register("phone")} placeholder="Your phone number" required type="tel" />
            <InputField id="contact-subject" label="Subject" maxLength={160} {...register("subject")} placeholder="How can we help?" required />
            <TextAreaField className="sm:col-span-2" id="contact-message" label="Message" maxLength={5000} minLength={10} {...register("message")} placeholder="Write your message..." required rows={5} />
          </div>
          <button className="primary-button mt-5 w-full sm:w-auto" disabled={submitting} type="submit">
            {submitting && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
            {submitting ? "Sending…" : "Send message"}
            {!submitting && <Icon name="arrow" className="h-[18px] w-[18px]" />}
          </button>
          <p className="mt-3 text-xs leading-5 text-slate-500">A confirmation appears only after the backend has saved your message.</p>
        </form>
      </section>
      <section className="border-t border-slate-200 bg-slate-50 px-4 py-10 sm:px-6 sm:py-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Office location</span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Addis Ababa, Ethiopia</h2>
            <p className="mt-2 text-sm text-slate-600">Open the location in Google Maps.</p>
          </div>
          <a className="secondary-button w-fit" href="https://maps.google.com/?q=Addis+Ababa%2C+Ethiopia" rel="noreferrer" target="_blank">
            <Icon name="pin" className="h-4 w-4" /> View map
          </a>
        </div>
      </section>
    </main>
  );
}
