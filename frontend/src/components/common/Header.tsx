import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import Button from "./Button";
import Icon from "../Icon";
import { useTheme } from "../../hooks/useTheme";

const navigation = [
  { label: "Home", to: "/" },
  { label: "About", to: "/about" },
  { label: "Services", to: "/services" },
  { label: "Contact", to: "/contact" }
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className={`sticky top-0 z-30 transition-all duration-300 ${scrolled || menuOpen ? "border-b border-slate-200/70 bg-white/80 shadow-sm backdrop-blur-xl" : "border-b border-transparent bg-white/50 backdrop-blur-md"}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link aria-label="Smart ERP home" className="group inline-flex items-center gap-3 text-slate-900" onClick={closeMenu} to="/">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-400 via-brand-500 to-brand-700 text-lg font-bold text-white shadow-lg shadow-brand-500/30 transition group-hover:scale-105">S</span>
          <span className="text-lg font-extrabold tracking-tight">Smart<span className="bg-gradient-to-r from-brand-500 to-brand-700 bg-clip-text text-transparent">ERP</span></span>
        </Link>

        <button
          type="button"
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          className="mr-2 grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white/70 text-slate-800 transition hover:bg-white"
          onClick={toggleTheme}
        >
          <Icon name={theme === "dark" ? "spark" : "clock"} className="h-5 w-5" />
        </button>
        <button
          aria-controls="main-navigation"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white/70 text-slate-800 transition hover:bg-white md:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          <Icon className="h-5 w-5" name={menuOpen ? "close" : "menu"} />
        </button>

        <nav
          aria-label="Main navigation"
          className={`${menuOpen ? "block" : "hidden"} absolute left-0 right-0 top-full border-b border-slate-200 bg-white/95 px-4 pb-4 shadow-xl backdrop-blur-xl md:static md:block md:border-0 md:bg-transparent md:px-0 md:pb-0 md:shadow-none md:backdrop-blur-none`}
          id="main-navigation"
        >
          <div className="md:flex md:items-center md:gap-6">
            <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-1 md:rounded-full md:border md:border-slate-200/80 md:bg-white/70 md:p-1 md:shadow-sm">
              {navigation.map((item) => (
                <NavLink
                  className={({ isActive }) => `rounded-lg px-4 py-3 text-sm font-semibold transition md:rounded-full md:py-2 ${isActive ? "bg-brand-50 text-brand-700 md:bg-brand-600 md:text-white md:shadow" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 md:hover:bg-slate-100"}`}
                  end={item.to === "/"}
                  key={item.label}
                  onClick={closeMenu}
                  to={item.to}
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
            <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 md:mt-0 md:flex-row md:items-center md:gap-3 md:border-0 md:pt-0">
              <Link className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900" onClick={closeMenu} to="/login">Sign in</Link>
              <Button className="w-full md:w-auto" onClick={closeMenu} to="/register" withArrow>Get started</Button>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
