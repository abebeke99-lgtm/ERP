import Icon from "../../components/Icon.jsx";
import { erpModules, technologies } from "../../data/publicContent.js";

export default function About() {
  return (
    <main id="main-content">
      <section className="bg-gradient-to-br from-slate-50 via-white to-brand-50 px-4 py-16 text-center sm:px-6 sm:py-20">
        <div className="mx-auto max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-brand-700">About Smart ERP</span>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">Bringing organizational work into focus.</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-600">One integrated web-based system for the operations and information organizations rely on.</p>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-14 sm:px-6 md:grid-cols-[auto_1fr] md:gap-7 md:py-20 lg:px-8">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-700">
          <Icon name="spark" className="h-7 w-7" />
        </span>
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">About Smart ERP</span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">One connected system for everyday operations</h2>
          <p className="mt-4 max-w-4xl text-sm leading-7 text-slate-600 sm:text-base">Smart ERP is an integrated web-based Enterprise Resource Planning system designed to bring important organizational operations into one centralized platform. It connects finance, accounting, audit, human resources, inventory, procurement, sales, customers, and reporting in a shared workspace.</p>
        </div>
      </section>
      <section className="bg-slate-50 px-4 py-14 sm:px-6 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Our mission</span>
            <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900">Make management simpler and more connected.</h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">To help organizations manage their operations efficiently through connected, accessible, and reliable digital solutions.</p>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Our vision</span>
            <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900">Support confident, transparent operations.</h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">To provide organizations with a unified platform that supports smarter management and informed decisions.</p>
          </article>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">How we work</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Our core values</h2>
        </div>
        <ul className="mx-auto mt-7 grid max-w-5xl gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {["Innovation", "Efficiency", "Transparency", "Security", "Reliability", "Customer focus"].map((value) => (
            <li className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-800" key={value}>
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-700"><Icon name="completed" className="h-4 w-4" /></span>
              {value}
            </li>
          ))}
        </ul>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto mb-9 max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">What we work toward</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Our objectives</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">Practical goals for more connected and well-informed organizational work.</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            "Integrate organizational departments.",
            "Improve data management.",
            "Reduce manual processes.",
            "Improve operational efficiency.",
            "Support transparent management.",
            "Provide accurate reports for decision-making."
          ].map((objective, index) => (
            <li className="flex min-h-20 items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 text-sm font-medium leading-6 text-slate-700" key={objective}>
              <span className="text-xs font-bold tracking-wider text-brand-700">0{index + 1}</span>{objective}
            </li>
          ))}
        </ul>
      </section>
      <section className="scroll-mt-20 bg-slate-50 px-4 py-14 sm:px-6 sm:py-20" id="core-modules">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-9 max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">One platform, connected teams</span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Our core modules</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">Each module supports a different part of organizational management.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {erpModules.map((module) => (
              <article className="scroll-mt-24 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card" id={module.id} key={module.id}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
                  <Icon name={module.icon} className="h-[22px] w-[22px]" />
                </span>
                <div><h3 className="text-sm font-semibold text-slate-900">{module.title}</h3><p className="mt-1.5 text-xs leading-5 text-slate-600">{module.description}</p></div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto mb-9 max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">The technology</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">Built with a modern web stack</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">The application brings together a React frontend and a Node-based backend.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {technologies.map((technology) => (
            <article className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4" key={technology.name}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700">{technology.name === "JWT" ? "JWT" : technology.name.slice(0, 2)}</span>
              <div><h3 className="text-sm font-semibold text-slate-900">{technology.name}</h3><p className="mt-1 text-xs text-slate-500">{technology.description}</p></div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
