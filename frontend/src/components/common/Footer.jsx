import { Link } from "react-router-dom";
import Icon from "../Icon.jsx";
import { erpModules } from "../../data/publicContent.js";

const contactItems = [
  { icon: "phone", label: "0986481821", href: "tel:0986481821" },
  { icon: "mail", label: "abebeke99@gmail.com", href: "mailto:abebeke99@gmail.com" },
  { icon: "pin", label: "Addis Ababa, Ethiopia", href: "https://maps.google.com/?q=Addis+Ababa%2C+Ethiopia" }
];

export default function Footer() {
  return (
    <footer className="bg-navy-900 text-slate-300">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-8 gap-y-10 px-4 py-12 sm:px-6 sm:py-14 lg:grid-cols-4 lg:px-8">
        <div className="col-span-2 lg:col-span-1">
          <Link aria-label="Smart ERP home" className="inline-flex items-center gap-3 text-white" to="/">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-lg font-bold text-white">S</span>
            <span className="text-lg font-bold tracking-tight">Smart<span className="text-brand-300">ERP</span></span>
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-6 text-slate-400">An integrated workspace for organizational operations, designed to bring teams and information together.</p>
        </div>
        <div className="flex flex-col items-start gap-3">
          <h2 className="mb-1 text-sm font-semibold text-white">Quick links</h2>
          <Link className="text-sm text-slate-400 transition hover:text-white" to="/">Home</Link>
          <Link className="text-sm text-slate-400 transition hover:text-white" to="/about">About us</Link>
          <Link className="text-sm text-slate-400 transition hover:text-white" to="/services">Services</Link>
          <Link className="text-sm text-slate-400 transition hover:text-white" to="/contact">Contact us</Link>
          <Link className="text-sm text-slate-400 transition hover:text-white" to="/login">Login</Link>
        </div>
        <div className="flex flex-col items-start gap-3">
          <h2 className="mb-1 text-sm font-semibold text-white">Our modules</h2>
          {erpModules.filter(({ id }) => ["finance", "accounting", "human-resources", "inventory", "procurement", "sales"].includes(id))
            .map((module) => (
              <Link className="text-sm text-slate-400 transition hover:text-white" key={module.id} to={`/services#${module.id}`}>{module.title.replace(" Management", "").replace("Human Resource", "HR")}</Link>
            ))}
        </div>
        <div className="col-span-2 flex flex-col items-start gap-3 lg:col-span-1">
          <h2 className="mb-1 text-sm font-semibold text-white">Contact information</h2>
          {contactItems.map((item) => (
            <a className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-white" href={item.href} key={item.icon} rel={item.href.startsWith("https:") ? "noreferrer" : undefined} target={item.href.startsWith("https:") ? "_blank" : undefined}>
              <Icon className="h-[17px] w-[17px] shrink-0 text-brand-300" name={item.icon} />{item.label}
            </a>
          ))}
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-3 border-t border-white/10 px-4 py-5 text-xs text-slate-400 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <span>© 2026 Smart ERP. All rights reserved.</span>
      </div>
    </footer>
  );
}
