import { Link } from "react-router-dom";

export default function ModuleCard({ module }) {
  return (
    <Link
      to={`/modules/${module.id}`}
      className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-100 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2"
    >
      <div className="flex items-start justify-between gap-3">
        <span className={`grid h-11 w-11 place-items-center rounded-xl text-xs font-bold ${module.color}`}>{module.initials}</span>
        <span className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" aria-hidden="true">↗</span>
      </div>
      <h3 className="mt-4 font-semibold text-slate-900">{module.name}</h3>
      <p className="mt-1.5 text-sm leading-6 text-slate-500">{module.description}</p>
      <p className="mt-4 text-xs font-medium text-brand-700">Setup placeholder</p>
    </Link>
  );
}
