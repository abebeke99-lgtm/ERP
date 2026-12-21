import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { getRoleMenu } from "../config/menuConfig.js";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";
import LogoutButton from "./LogoutButton";

function MenuNode({ item, collapsed, onNavigate, onExpand }) {
  const location = useLocation();
  const hasActiveChild = item.children?.some((child) =>
    child.path === location.pathname
    || child.children?.some((nested) => nested.path === location.pathname)
  );
  const [expanded, setExpanded] = useState(Boolean(hasActiveChild));

  useEffect(() => {
    if (hasActiveChild) setExpanded(true);
  }, [hasActiveChild]);

  if (item.type === "group") {
    return (
      <li>
        <button
          type="button"
          aria-expanded={collapsed ? undefined : expanded}
          aria-label={collapsed ? `Expand navigation for ${item.label}` : undefined}
          title={collapsed ? item.label : undefined}
          onClick={() => {
            if (collapsed) {
              setExpanded(true);
              onExpand();
            } else {
              setExpanded((value) => !value);
            }
          }}
          className={`group relative flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-white/10 ${hasActiveChild ? "font-semibold text-white" : "text-slate-300 hover:text-white"}`}
        >
          {hasActiveChild && <span aria-hidden="true" className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-500" />}
          <Icon name={item.icon} className="h-5 w-5 shrink-0" />
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              <Icon name="arrow" className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${expanded ? "rotate-90" : ""}`} />
            </>
          )}
        </button>
        {!collapsed && expanded && (
          <ul className="ml-5 mt-1 space-y-1 border-l border-white/10 pl-3">
            {item.children.map((child) => (
              <MenuNode key={child.path || child.label} item={child} collapsed={false} onNavigate={onNavigate} onExpand={onExpand} />
            ))}
          </ul>
        )}
      </li>
    );
  }

  return (
    <li>
      <NavLink
        end
        to={item.path}
        title={collapsed ? item.label : undefined}
        aria-label={collapsed ? item.label : undefined}
        onClick={onNavigate}
        className={({ isActive }) => `group relative flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${isActive ? "bg-brand-500/15 font-semibold text-white ring-1 ring-inset ring-brand-500/30" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}
      >
        {({ isActive }) => (
          <>
            {isActive && <span aria-hidden="true" className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-500" />}
            <Icon name={item.icon} className="h-5 w-5 shrink-0" />
            {!collapsed && <span className="min-w-0 truncate">{item.label}</span>}
          </>
        )}
      </NavLink>
    </li>
  );
}

export default function Sidebar({ open, collapsed, onNavigate, onExpand }) {
  const { user } = useAuth();
  const roleMenu = getRoleMenu(user);

  return (
    <aside
      aria-label="Sidebar"
      className={`fixed inset-y-0 left-0 z-40 flex ${collapsed ? "w-20" : "w-64"} flex-col bg-navy-900 text-white shadow-2xl shadow-navy-950/30 transition-[width,transform] duration-200 md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
    >
      <div className={`flex h-16 shrink-0 items-center gap-3 border-b border-white/10 ${collapsed ? "justify-center px-2" : "px-4"}`}>
        <Link
          to={roleMenu?.dashboardPath || "/"}
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-900"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-base font-bold text-white shadow-sm">S</span>
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate font-bold tracking-tight">Smart ERP</span>
              <span className="block truncate text-xs text-slate-400">Enterprise workspace</span>
            </span>
          )}
        </Link>
        {!collapsed && (
          <button
            type="button"
            aria-label="Close navigation"
            className="ml-auto grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white md:hidden"
            onClick={onNavigate}
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-5">
        {!collapsed && (
          <p className="px-3 pb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            {roleMenu?.roleName || "Workspace"}
          </p>
        )}
        <ul className="space-y-1">
          {roleMenu?.items.map((item) => (
            <MenuNode key={item.path || item.label} item={item} collapsed={collapsed} onNavigate={onNavigate} onExpand={onExpand} />
          ))}
        </ul>
      </nav>

      <div className={`border-t border-white/10 p-3 ${collapsed ? "flex justify-center" : ""}`}>
        <LogoutButton className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-300 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-60 ${collapsed ? "justify-center" : "w-full"}`}>
          <Icon name="security" className="h-5 w-5 shrink-0" />
          {!collapsed && <span>Sign out</span>}
        </LogoutButton>
        {!collapsed && (
          <div className="mt-3 border-t border-white/10 px-2 pt-3">
            <p className="truncate text-xs font-medium text-slate-300">{typeof user?.role === "string" ? user.role : user?.role?.name || "ERP user"}</p>
            <p className="mt-1 text-[11px] leading-5 text-slate-500">Menu access follows your assigned role.</p>
          </div>
        )}
      </div>
    </aside>
  );
}
