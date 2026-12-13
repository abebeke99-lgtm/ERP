import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import Button from "./Button.jsx";
import Icon from "../Icon.jsx";

const navigation = [
  { label: "Home", to: "/" },
  { label: "About Us", to: "/about" },
  { label: "Services", to: "/services" },
  { label: "Contact Us", to: "/contact" }
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link aria-label="Smart ERP home" className="inline-flex items-center gap-3 text-slate-800" onClick={closeMenu} to="/">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-bold text-white shadow-sm">S</span>
          <span className="text-lg font-bold tracking-tight">Smart<span className="text-brand-600">ERP</span></span>
        </Link>
        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="grid h-11 w-11 place-items-center rounded-lg border border-slate-200 text-slate-800 transition hover:bg-slate-50 md:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          <Icon className="h-5 w-5" name={menuOpen ? "close" : "menu"} />
        </button>
        <nav
          aria-label="Main navigation"
          className={`${menuOpen ? "block" : "hidden"} absolute left-0 right-0 top-full border-b border-slate-200 bg-white px-4 pb-4 shadow-lg md:static md:block md:border-0 md:bg-transparent md:px-0 md:pb-0 md:shadow-none`}
        >
          <div className="md:flex md:items-center md:gap-9">
            <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-7">
            {navigation.map((item) => (
              <NavLink
                className={({ isActive }) => `rounded-md px-3 py-3 text-sm font-medium transition hover:bg-slate-50 hover:text-slate-900 md:px-0 md:py-2 md:hover:bg-transparent ${isActive ? "text-brand-700" : "text-slate-600"}`}
                end={item.to === "/"}
                key={item.label}
                onClick={closeMenu}
                to={item.to}
              >
                {item.label}
              </NavLink>
            ))}
            </div>
            <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 md:mt-0 md:flex-row md:items-center md:gap-5 md:border-0 md:pt-0">
              <Link className="rounded-md px-3 py-2 text-sm font-semibold text-slate-600 transition hover:text-slate-900 md:px-0" onClick={closeMenu} to="/login">Login</Link>
              <Button className="w-full md:w-auto" onClick={closeMenu} to="/register">Get Started</Button>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
