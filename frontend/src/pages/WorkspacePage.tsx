import { Link, useLocation } from "react-router-dom";
import { findPageByPath, getRoleMenu } from "../config/menuConfig.js";
import { getDashboardPath } from "../config/rolePermissions.js";
import { useAuth } from "../context/AuthContext";
import Icon from "../components/Icon";
import ProfilePage from "./ProfilePage";
import EmptyState from "../components/common/EmptyState";
import PageHeader from "../components/common/PageHeader";
import ErpModulePage from "./ErpModulePage";
import LeaveRequestsPage from "./LeaveRequestsPage";

function UnavailableNotice({ title }) {
  return (
    <EmptyState
      className="mt-7 bg-white py-10"
      description="This page is a frontend scaffold. Its backend data and workflow API has not been implemented, so no records or sample values are shown."
      icon="file"
      title={`No live ${title.toLowerCase()} data`}
    />
  );
}

function WorkflowPreview({ steps }) {
  return (
    <section className="surface-card mt-6 p-5 sm:p-6" aria-labelledby="workflow-heading">
      <h2 id="workflow-heading" className="text-lg font-semibold tracking-tight text-slate-900">Workflow stages</h2>
      <p className="mt-1 text-sm text-slate-500">Process outline only. Workflow actions and status tracking are not connected to a backend.</p>
      <ol className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((step, index) => (
          <li key={step} className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">{index + 1}</span>
            <span className="pt-1 text-sm font-medium text-slate-700">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function WorkspacePage() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const roleMenu = getRoleMenu(user);
  const page = findPageByPath(roleMenu, pathname);
  const dashboardPath = getDashboardPath(user);

  if (!page) {
    return (
      <section className="surface-card p-6 sm:p-8">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Page unavailable</h1>
        <p className="mt-2 text-sm text-slate-600">This page is not part of your assigned role workspace.</p>
      </section>
    );
  }

  if (page.pageType === "profile") return <ProfilePage />;

  if (page.pageType === "leaveRequests" || page.pageType === "leaveManagement") {
    return <LeaveRequestsPage page={page} leaveAction={page.leaveAction || "mine"} />;
  }

  return (
    <div>
      <PageHeader
        actions={dashboardPath && (
          <Link to={dashboardPath} className="secondary-button">
            <Icon name="dashboard" className="h-4 w-4" /> Dashboard
          </Link>
        )}
        description={page.description}
        eyebrow={`${roleMenu.roleName} workspace`}
        title={page.label}
      />
      {page.workflow && <WorkflowPreview steps={page.workflow} />}
      <ErpModulePage title={page.label} description={page.description} moduleSlug={page.moduleSlug} />
    </div>
  );
}
