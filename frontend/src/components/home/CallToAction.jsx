import Button from "../common/Button.jsx";

export default function CallToAction() {
  return (
    <section className="bg-brand-50 px-4 py-12 sm:px-6 sm:py-14">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Start with a connected workspace</span>
          <h2 className="mt-3 max-w-3xl text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Ready to Simplify Your Organization&apos;s Management?</h2>
          <p className="mt-2 text-sm text-slate-600">Bring your organization&apos;s operations together with Smart ERP.</p>
        </div>
        <Button className="shrink-0" to="/register" withArrow>Get Started</Button>
      </div>
    </section>
  );
}
