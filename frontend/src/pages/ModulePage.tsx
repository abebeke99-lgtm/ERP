import { Link, useParams } from "react-router-dom";
import { erpModules } from "../data/publicContent.js";

export default function ModulePage() {
  const { moduleId } = useParams();
  const module = erpModules.find((item) => item.id === moduleId);

  if (!module) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Module not found</h1>
        <Link to="/dashboard" className="mt-4 inline-block text-sm font-medium text-brand-700 hover:underline">Return to overview</Link>
      </div>
    );
  }

  return (
    <div>
      <Link to="/dashboard" className="text-sm font-medium text-slate-500 hover:text-brand-700">← All modules</Link>
      <section className="mt-6 max-w-3xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700">ERP</span>
        <p className="mt-6 text-sm font-medium text-brand-700">Module setup</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{module.title}</h1>
        <p className="mt-3 leading-7 text-slate-600">{module.description}</p>
        <div className="mt-6 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-600">
          This page confirms frontend routing is configured. Module data, permissions, and workflows are intentionally not implemented in Step 1.
        </div>
      </section>
    </div>
  );
}
