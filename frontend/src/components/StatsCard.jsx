import Icon from "./Icon.jsx";

export default function StatsCard({ label, value, note, icon = "reports" }) {
  return (
    <article className="surface-card p-4 transition hover:shadow-card-hover sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium leading-5 text-slate-600">{label}</p>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>
      <p aria-label={value === "—" ? `${label} data unavailable` : undefined} className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{value}</p>
      {note && <p className="mt-2 text-xs text-slate-500">{note}</p>}
    </article>
  );
}
