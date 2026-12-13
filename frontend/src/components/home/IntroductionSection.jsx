import Icon from "../Icon.jsx";

export default function IntroductionSection() {
  return (
    <section className="mx-auto grid max-w-7xl gap-5 px-4 py-14 sm:px-6 md:grid-cols-[auto_1fr] md:gap-7 md:py-20 lg:px-8">
      <div className="grid h-14 w-14 place-items-center rounded-2xl border border-brand-100 bg-brand-50 text-brand-700"><Icon name="database" className="h-7 w-7" /></div>
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">A clearer way to work</span>
        <h2 className="mt-2 max-w-3xl text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">One Platform. Complete Business Management.</h2>
        <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-600 sm:text-base">Smart ERP helps organizations manage daily operations from one centralized system. Connect the information and workflows used across departments, while giving each team access that reflects its responsibilities.</p>
      </div>
    </section>
  );
}
