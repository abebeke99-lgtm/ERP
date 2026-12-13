import { Link } from "react-router-dom";
import Icon from "../components/Icon.jsx";
import StatusBadge from "../components/common/StatusBadge.jsx";
import { getDashboardPath } from "../config/rolePermissions.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function UnauthorizedPage() {
  const { user } = useAuth();
  const dashboardPath = getDashboardPath(user) || "/";
  return (
    <section className="surface-card mx-auto my-12 max-w-xl overflow-hidden border-amber-200">
      <div aria-hidden="true" className="h-1.5 w-full bg-gradient-to-r from-amber-400 to-amber-600" />
      <div className="p-6 sm:p-8">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-200">
          <Icon className="h-6 w-6" name="security" />
        </span>
        <div className="mt-4"><StatusBadge tone="warning">Access restricted</StatusBadge></div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">You don’t have permission to view this page</h1>
        <p className="mt-3 text-sm leading-7 text-slate-600">Your assigned role does not include this workspace. If you believe this is a mistake, contact your administrator.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link className="primary-button" to={dashboardPath}>Return to dashboard</Link>
          <Link className="secondary-button" to="/">Go to homepage</Link>
        </div>
      </div>
    </section>
  );
}
