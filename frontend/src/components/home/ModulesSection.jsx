import { Link } from "react-router-dom";
import Icon from "../Icon.jsx";
import { erpModules } from "../../data/publicContent.js";

export default function ModulesSection() {
  return (
    <section className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-24 lg:px-8" id="modules">
      <div className="mx-auto mb-9 max-w-2xl text-center">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">A connected toolkit</span>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Everything your teams need, in one place</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">Explore the modules that bring essential organizational workflows together.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {erpModules.map((module) => (
          <article className="group relative flex min-h-56 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1.5 hover:border-brand-300 hover:shadow-card-hover" key={module.id}>
            <div aria-hidden="true" className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-brand-50 transition duration-300 group-hover:scale-150 group-hover:bg-brand-100" />
            <div className="relative grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-brand-50 to-brand-100 text-brand-700 transition group-hover:from-brand-500 group-hover:to-brand-700 group-hover:text-white group-hover:shadow-lg group-hover:shadow-brand-500/30">
              <Icon name={module.icon} className="h-[23px] w-[23px]" />
            </div>
<<<<<<< HEAD
            <h3 className="mt-4 text-base font-semibold text-slate-900">{module.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{module.description}</p>
            <Link aria-label={`Learn more about ${module.title}`} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-800" to={`/services#${module.id}`}>
=======
            <h3 className="relative mt-5 text-base font-bold text-slate-900">{module.title}</h3>
            <p className="relative mt-2 flex-1 text-sm leading-6 text-slate-600">{module.description}</p>
            <Link aria-label={`Learn more about ${module.title}`} className="relative mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-700 transition-all group-hover:gap-3 hover:text-brand-800" to={`/services#${module.id}`}>
>>>>>>> a6ea6a1 (Update Smart ERP System)
              Learn more <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
