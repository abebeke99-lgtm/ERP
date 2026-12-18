import Icon from "../Icon.jsx";

const steps = [
  { icon: "shield", title: "Sign in securely", text: "Each person signs in and lands in a workspace shaped by their role and permissions." },
  { icon: "database", title: "Work from shared records", text: "Orders, stock, payroll and accounting entries draw on the same connected data." },
  { icon: "reports", title: "Review and report", text: "Audit logs, ledgers and reports show what happened, who did it, and when." }
];

export default function HowItWorks() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">How it works</span>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">From sign-in to insight in three steps</h2>
      </div>
      <ol className="relative mt-12 grid gap-6 md:grid-cols-3">
        <div aria-hidden="true" className="absolute left-[16%] right-[16%] top-7 hidden h-px bg-gradient-to-r from-transparent via-brand-300 to-transparent md:block" />
        {steps.map((step, index) => (
          <li className="relative rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-card-hover" key={step.title}>
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-500/30"><Icon className="h-6 w-6" name={step.icon} /></span>
            <span className="mt-4 block text-xs font-bold tracking-widest text-brand-600">STEP {index + 1}</span>
            <h3 className="mt-1 text-lg font-bold text-slate-900">{step.title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
