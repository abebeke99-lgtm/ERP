import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getRoleMenu } from "../config/menuConfig.js";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../services/api.js";
import Alert from "../components/common/Alert.jsx";
import Badge from "../components/common/Badge.jsx";
import DashboardCard from "../components/common/DashboardCard.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import Icon from "../components/Icon.jsx";
import DashboardHeader from "../components/dashboard/DashboardHeader.jsx";
import TaskDashboardSection from "../components/dashboard/TaskDashboardSection.jsx";
import StatusBadge from "../components/common/StatusBadge.jsx";

function summaryIcon(label) {
  const name = label.toLowerCase();
  if (/user|employee|customer|people/.test(name)) return "users";
  if (/attendance|leave/.test(name)) return "attendance";
  if (/finance|income|expense|budget|balance|payment|payroll|cash|invoice/.test(name)) return "finance";
  if (/inventory|stock|item|goods/.test(name)) return "inventory";
  if (/audit|activity|transaction|finding/.test(name)) return "audit";
  if (/purchase|supplier|procurement|order|request/.test(name)) return "procurement";
  if (/sales/.test(name)) return "sales";
  return "reports";
}

function ModuleCard({ label }) {
  return (
    <article className="surface-card flex flex-col p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium leading-5 text-slate-700">{label}</p>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
          <Icon name={summaryIcon(label)} className="h-5 w-5" />
        </span>
      </div>
      <div className="mt-4">
        <Badge tone="neutral">Not connected</Badge>
      </div>
      <p className="mt-2 text-xs leading-5 text-slate-500">Awaiting an authorized data API for this module.</p>
    </article>
  );
}

function EmptyPanel({ title, icon = "reports" }) {
  return (
    <DashboardCard title={title} icon={icon}>
      <EmptyState
        description="No live data is available yet. This panel activates when its authorized backend API is connected."
        icon={icon}
        title="No data available"
      />
    </DashboardCard>
  );
}

function ServiceHealth() {
  const [health, setHealth] = useState({ loading: true, data: null });

  useEffect(() => {
    let active = true;
    api.get("/health")
      .then(({ data }) => {
        if (active) setHealth({ loading: false, data });
      })
      .catch((error) => {
        if (!active) return;
        const data = error.response?.data;
        setHealth({
          loading: false,
          data: data || { status: "unreachable", database: "unknown" }
        });
      });
    return () => { active = false; };
  }, []);

  let label = "Checking API…";
  let tone = "neutral";
  if (!health.loading) {
    if (health.data?.status === "ready" && health.data?.database === "connected") {
      label = "API ready · database connected";
      tone = "success";
    } else if (health.data?.database === "disconnected") {
      label = "API reached · database disconnected";
      tone = "warning";
    } else {
      label = "API unavailable";
      tone = "error";
    }
  }

  return (
    <div role="status" aria-live="polite"><StatusBadge tone={tone}>{label}</StatusBadge></div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const location = useLocation();
  const roleMenu = getRoleMenu(user);

  if (!roleMenu) {
    return <p className="surface-card p-6 text-sm text-slate-600">No dashboard is configured for this role.</p>;
  }

  const firstName = user?.firstName || user?.username || "";
  return (
    <div className="space-y-7">
      {location.state?.success && <Alert variant="success">{location.state.success}</Alert>}

      <DashboardHeader
        actions={<ServiceHealth />}
        description="Your role-specific Smart ERP overview. Live task data is shown first; other module figures require their own authorized APIs."
        roleName={roleMenu.roleName}
        name={firstName}
      />

      <TaskDashboardSection roleMenu={roleMenu} />

      {roleMenu.cards.length > 0 && (
        <section aria-labelledby="modules-heading" className="space-y-4">
          <div>
            <h2 id="modules-heading" className="text-xl font-bold tracking-tight text-slate-900">Workspace modules</h2>
            <p className="mt-1 text-sm text-slate-600">Role-specific metrics appear once their authorized data APIs are connected. No placeholder figures are shown.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {roleMenu.cards.map((label) => <ModuleCard key={label} label={label} />)}
          </div>
        </section>
      )}

      {roleMenu.charts.length > 0 && (
        <section aria-labelledby="analytics-heading" className="space-y-4">
          <div>
            <h2 id="analytics-heading" className="text-xl font-bold tracking-tight text-slate-900">Analytics</h2>
            <p className="mt-1 text-sm text-slate-600">Charts activate when real, permission-filtered reporting data is available.</p>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {roleMenu.charts.map((title) => <EmptyPanel key={title} title={title} />)}
          </div>
        </section>
      )}

      {roleMenu.panels.length > 0 && (
        <section className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3" aria-label="Dashboard activity">
          {roleMenu.panels.map((title) => <EmptyPanel key={title} title={title} icon={title.includes("Alert") ? "alerts" : title.includes("Approval") ? "roles" : "history"} />)}
        </section>
      )}
    </div>
  );
}
