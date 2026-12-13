import { useLocation } from "react-router-dom";
import { findPageByPath, getRoleMenu } from "../config/menuConfig.js";
import { useAuth } from "../context/AuthContext.jsx";
import Icon from "./Icon.jsx";

export default function Breadcrumb() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const roleMenu = getRoleMenu(user);
  const page = findPageByPath(roleMenu, pathname);
  const labels = page?.breadcrumbs || ["Workspace"];

  return (
    <nav aria-label="Breadcrumb" className="mb-5">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        <li className="flex items-center gap-1.5 font-medium text-slate-500">
          <Icon name="dashboard" className="h-3.5 w-3.5" />
          Smart ERP
        </li>
        {labels.map((label, index) => (
          <li key={`${label}-${index}`} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="text-slate-300">/</span>
            <span className={index === labels.length - 1 ? "font-medium text-slate-800" : ""} aria-current={index === labels.length - 1 ? "page" : undefined}>
              {label}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
