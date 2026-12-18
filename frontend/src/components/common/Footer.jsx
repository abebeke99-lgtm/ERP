import { Link } from "react-router-dom";
import Icon from "../Icon.jsx";
import { erpModules } from "../../data/publicContent.js";

const contactItems = [
  { icon: "phone", label: "0986481821", href: "tel:0986481821" },
  { icon: "mail", label: "abebeke99@gmail.com", href: "mailto:abebeke99@gmail.com" },
  { icon: "pin", label: "Addis Ababa, Ethiopia", href: "https://maps.google.com/?q=Addis+Ababa%2C+Ethiopia" }
];

const linkClass = "text-sm text-slate-400 transition hover:translate-x-0.5 hover:text-white";

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-navy-950 text-slate-300">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-brand-600/20 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 pb-12 lg:grid-cols-4">
          <div className="col-span-2 lg:col-span-1">
            <Link aria-label="Smart ERP home" className="inline-flex items-center gap-3 text-white" to="/">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 text-lg font-bold shadow-lg shadow-brand-500/30">S</span>
              <span className="text-lg font-extrabold tracking-tight">Smart<span className="text-brand-300">ERP</span></span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-6 text-slate-400">An integrated workspace for organizational operations, designed to bring teams and information together.</p>
          </div>
          <div className="flex flex-col items-start gap-3">
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wider text-white">Company</h2>
            <Link className={linkClass} to="/">Home</Link>
            <Link className={linkClass} to="/about">About us</Link>
            <Link className={linkClass} to="/services">Services</Link>
            <Link className={linkClass} to="/contact">Contact us</Link>
            <Link className={linkClass} to="/login">Sign in</Link>
          </div>
          <div className="flex flex-col items-start gap-3">
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wider text-white">Modules</h2>
            {erpModules.filter(({ id }) => ["finance", "accounting", "human-resources", "inventory", "procurement", "sales"].includes(id)).map((module) => (
              <Link className={linkClass} key={module.id} to={`/services#${module.id}`}>{module.title.replace(" Management", "").replace("Human Resource", "HR")}</Link>
            ))}
          </div>
          <div className="col-span-2 flex flex-col items-start gap-3 lg:col-span-1">
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wider text-white">Contact</h2>
            {contactItems.map((item) => (
              <a className="flex items-center gap-2.5 text-sm text-slate-400 transition hover:text-white" href={item.href} key={item.icon} rel={item.href.startsWith("https:") ? "noreferrer" : undefined} target={item.href.startsWith("https:") ? "_blank" : undefined}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/5 text-brand-300"><Icon className="h-4 w-4" name={item.icon} /></span>
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} Smart ERP. All rights reserved.</span>
          <span>Built for connected, role-based operations.</span>
        </div>
      </div>
    </footer>
  );
}
