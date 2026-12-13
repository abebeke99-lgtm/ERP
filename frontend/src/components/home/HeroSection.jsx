import Button from "../common/Button.jsx";
import Icon from "../Icon.jsx";

export default function HeroSection() {
  const barHeights = ["h-[34%]", "h-[52%]", "h-[43%]", "h-[69%]", "h-[48%]", "h-[77%]", "h-[58%]", "h-[86%]", "h-[65%]", "h-[72%]", "h-[54%]", "h-[91%]"];

  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-br from-slate-50 via-white to-brand-50 px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
      <div className="pointer-events-none absolute -right-32 -top-40 -z-10 h-96 w-96 rounded-full bg-brand-100/60 blur-3xl"></div>
      <div className="pointer-events-none absolute -bottom-48 left-1/3 -z-10 h-96 w-96 rounded-full bg-brand-100/50 blur-3xl"></div>
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
            <Icon name="spark" className="h-4 w-4" /> Connected operations
          </span>
          <h1 className="mt-5 max-w-2xl text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Manage Your Entire Organization with <span className="text-brand-600">Smart ERP</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-600">
            Smart ERP brings finance, accounting, human resources, inventory, procurement, sales, and customer management together in one centralized platform.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button to="/register" withArrow>Get Started</Button>
            <Button to="/services" variant="secondary">Explore Services</Button>
          </div>
          <div className="mt-6 flex items-center gap-2 text-xs text-slate-500">
            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
            One connected workspace for your organization
          </div>
        </div>
        <div aria-label="Illustrative Smart ERP dashboard preview" className="rounded-2xl border border-slate-200 bg-white/90 p-3 shadow-2xl shadow-slate-900/10 sm:p-5" role="img">
          <div className="flex items-center justify-between border-b border-slate-100 px-1 pb-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <span className="h-2.5 w-2.5 rounded-sm bg-brand-600"></span> Smart ERP
              <span className="ml-1 text-[9px] font-medium tracking-widest text-slate-400">WORKSPACE</span>
            </div>
            <div className="grid h-7 w-7 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">S</div>
          </div>
          <div className="grid min-h-72 grid-cols-[30px_1fr] overflow-hidden rounded-lg border border-slate-100 bg-slate-50 sm:min-h-80 sm:grid-cols-[42px_1fr]">
            <div className="flex flex-col items-center gap-3 border-r border-slate-100 bg-white py-4">
              <span className="h-3 w-3 rounded-sm bg-brand-600"></span><span className="h-3 w-3 rounded-sm bg-slate-200"></span>
              <span className="h-3 w-3 rounded-sm bg-slate-200"></span><span className="h-3 w-3 rounded-sm bg-slate-200"></span>
              <span className="h-3 w-3 rounded-sm bg-slate-200"></span>
            </div>
            <div className="min-w-0 p-3 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div><span className="block text-[9px] font-semibold uppercase tracking-widest text-slate-400">Overview</span><strong className="mt-1 block text-xs text-slate-800 sm:text-sm">Operations overview</strong></div>
                <span className="rounded-md bg-brand-50 px-2 py-1 text-[8px] font-medium text-brand-700 sm:text-[10px]">Illustrative preview</span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {["Finance", "Inventory", "People"].map((label) => (
                  <div className="rounded-lg border border-slate-100 bg-white p-2.5 sm:p-3" key={label}>
                    <span className="text-[9px] text-slate-500">{label}</span>
                    <span className="mt-2 block h-2 w-4/5 rounded bg-slate-200"></span>
                    <span className="mt-1.5 block h-1.5 w-1/2 rounded bg-slate-100"></span>
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-lg border border-slate-100 bg-white p-3">
                <div className="flex items-center justify-between">
                  <strong className="text-[10px] text-slate-700 sm:text-xs">Activity overview</strong>
                  <span className="text-[9px] text-slate-400">Operations</span>
                </div>
                <div aria-hidden="true" className="mt-3 flex h-24 items-end justify-between gap-1 border-b border-slate-100 bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_22px,#f1f5f9_23px,transparent_24px)] px-1">
                  {barHeights.map((height, index) => (
                    <i className={`w-[5.5%] rounded-t-sm ${height} ${index % 3 === 2 ? "bg-brand-200" : "bg-brand-300"}`} key={index}></i>
                  ))}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[9px] text-slate-500">
                <span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-emerald-500"></i>Connected modules</span>
                <span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-brand-500"></i>Access controlled</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
