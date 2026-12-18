import { erpModules } from "../../data/publicContent.js";

export default function StatsStrip() {
  const stats = [
    { value: String(erpModules.length), label: "Connected modules" },
    { value: "8", label: "Role-based workspaces" },
    { value: "Secure", label: "Token-based sign-in" },
    { value: "1", label: "Source of truth" }
  ];
  return (
    <section aria-label="Smart ERP at a glance" className="relative z-10 mx-auto -mt-10 max-w-6xl px-4 sm:px-6">
      <dl className="grid grid-cols-2 divide-slate-100 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10 sm:grid-cols-4 sm:divide-x">
        {stats.map((stat) => (
          <div className="px-4 py-5 text-center" key={stat.label}>
            <dd className="bg-gradient-to-r from-brand-600 to-brand-800 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">{stat.value}</dd>
            <dt className="mt-1 text-xs font-medium text-slate-500">{stat.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}
