import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { findPageByPath, flattenMenu, getRoleMenu } from "../config/menuConfig.js";
import { getProfilePath } from "../config/rolePermissions.js";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";
import LogoutButton from "./LogoutButton";
import Dropdown from "./common/Dropdown";
import SearchBar from "./common/SearchBar";
import NotificationBell from "./tasks/NotificationBell";
import { useTheme } from "../hooks/useTheme";

interface SearchBoxProps {
  user: ReturnType<typeof useAuth>["user"];
  className?: string;
  onNavigate?: () => void;
  inputId?: string;
}

function SearchBox({ user, className = "", onNavigate, inputId = "workspace-search" }: SearchBoxProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const roleMenu = getRoleMenu(user);
  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term || !roleMenu) return [];
    return flattenMenu(roleMenu.items)
      .filter((item) => item.pageType !== "dashboard" && `${item.label} ${item.breadcrumbs.join(" ")}`.toLowerCase().includes(term))
      .slice(0, 6);
  }, [query, roleMenu]);

  function submitSearch(event) {
    event.preventDefault();
    if (results[0]) {
      navigate(results[0].path);
      setQuery("");
      setOpen(false);
      onNavigate?.();
    }
  }

  return (
    <form className={`relative w-full max-w-sm ${className}`} role="search" onSubmit={submitSearch}>
      <SearchBar
        id={inputId}
        autoComplete="off"
        className="!py-2"
        label="Search pages"
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        placeholder="Search pages..."
        value={query}
      />
      {open && query.trim() && (
        <div className="absolute left-0 right-0 top-12 z-30 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xl ring-1 ring-slate-900/5">
          {results.length ? results.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => {
                setQuery("");
                setOpen(false);
                onNavigate?.();
              }}
              className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-brand-50"
            >
              <span className="block text-sm font-medium text-slate-800">{item.label}</span>
              <span className="mt-0.5 block truncate text-xs text-slate-500">{item.breadcrumbs.slice(0, -1).join(" / ")}</span>
            </Link>
          )) : (
            <p className="px-3 py-2 text-sm text-slate-500">No matching pages for your role.</p>
          )}
        </div>
      )}
    </form>
  );
}

function UserMenu({ user }) {
  const profilePath = getProfilePath(user);
  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.username || user?.email || "ERP User";
  const initials = displayName.slice(0, 1).toUpperCase();

  return (
    <Dropdown
      label="Open user menu"
      panelClassName="w-[min(14rem,calc(100vw-2rem))] p-2"
      trigger={(
        <>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold text-white">{initials}</span>
          <span className="hidden min-w-0 sm:block">
            <span className="block truncate text-xs font-semibold text-slate-800">{displayName}</span>
            <span className="block truncate text-[11px] text-slate-500">{user?.role?.name || "ERP user"}</span>
          </span>
          <Icon name="arrow" className="hidden h-3.5 w-3.5 rotate-90 text-slate-400 sm:block" />
        </>
      )}
      triggerClassName="flex min-h-11 max-w-56 items-center gap-2 rounded-lg p-1.5 text-left transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-brand-500"
    >
      <div className="border-b border-slate-100 px-3 py-2">
        <p className="truncate text-sm font-semibold text-slate-900">{displayName}</p>
        <p className="truncate text-xs text-slate-500">{user?.email}</p>
      </div>
      {profilePath && (
        <Link to={profilePath} className="mt-1 flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
          <Icon name="profile" className="h-4 w-4" /> My profile
        </Link>
      )}
      <LogoutButton className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60">
        <Icon name="security" className="h-4 w-4" /> Sign out
      </LogoutButton>
    </Dropdown>
  );
}

export default function Topbar({ onMenuClick, onToggleSidebar }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const roleMenu = getRoleMenu(user);
  const page = findPageByPath(roleMenu, pathname);
  const pageTitle = page?.label || "Workspace";
  const section = page?.breadcrumbs?.slice(0, -1).join(" / ") || roleMenu?.roleName || "";
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-slate-200 bg-white/90 px-3 backdrop-blur sm:gap-3 sm:px-5 lg:px-7">
        <button
          type="button"
          aria-label="Open navigation"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 md:hidden"
          onClick={onMenuClick}
        >
          <Icon name="menu" className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label="Collapse or expand sidebar"
          title="Collapse or expand sidebar"
          className="hidden h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 md:grid"
          onClick={onToggleSidebar}
        >
          <Icon name="dashboard" className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          {section && <p className="truncate text-[11px] font-medium uppercase tracking-wide text-slate-400">{section}</p>}
          <h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">{pageTitle}</h1>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="grid h-11 w-11 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"
            onClick={toggleTheme}
          >
            <Icon name={theme === "dark" ? "spark" : "clock"} className="h-5 w-5" />
          </button>
          <SearchBox user={user} className="hidden flex-1 lg:block" inputId="workspace-search-desktop" />
          <button
            type="button"
            aria-label="Search pages"
            aria-expanded={mobileSearchOpen}
            className="grid h-11 w-11 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setMobileSearchOpen((value) => !value)}
          >
            <Icon name="search" className="h-5 w-5" />
          </button>
          <NotificationBell user={user} />
          <UserMenu user={user} />
        </div>
      </header>
      {mobileSearchOpen && (
        <div className="border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <SearchBox user={user} className="block max-w-none" inputId="workspace-search-mobile" onNavigate={() => setMobileSearchOpen(false)} />
        </div>
      )}
    </>
  );
}
