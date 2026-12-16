import { Link } from "react-router-dom";
import Icon from "../Icon.jsx";
import { erpModules } from "../../data/publicContent.js";

export default function ModulesSection() {
  return (
    <section className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-14 sm:px-6 sm:pb-20 lg:px-8" id="modules">
      <div className="mx-auto mb-9 max-w-2xl text-center">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">A connected toolkit</span>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Everything your teams need, in one place</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">Explore the modules that bring essential organizational workflows together.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {erpModules.map((module) => (
          <article className="group flex min-h-56 flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-brand-200 hover:shadow-card" key={module.id}>
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
              <Icon name={module.icon} className="h-[23px] w-[23px]" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">{module.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{module.description}</p>
            <Link aria-label={`Learn more about ${module.title}`} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-800" to={`/services#${module.id}`}>
              Learn more <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
