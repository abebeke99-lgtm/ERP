import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getRoleMenu } from "../config/menuConfig.js";
import { useAuth } from "../context/AuthContext";
import { api, getApiError, isLocalDemoMode } from "../services/api.ts";
import Alert from "../components/common/Alert";
import Badge from "../components/common/Badge";
import DashboardCard from "../components/common/DashboardCard";
import EmptyState from "../components/common/EmptyState";
import Icon from "../components/Icon";
import DashboardHeader from "../components/dashboard/DashboardHeader";
import TaskDashboardSection from "../components/dashboard/TaskDashboardSection";
import StatusBadge from "../components/common/StatusBadge";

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

function ModuleCard({ label, value, loading }) {
  return (
    <article className="surface-card flex flex-col p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium leading-5 text-slate-700">{label}</p>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
          <Icon name={summaryIcon(label)} className="h-5 w-5" />
        </span>
      </div>
      <div className="mt-4">
        <Badge tone={loading ? "neutral" : value == null ? "warning" : "success"}>
          {loading ? "Loading" : value == null ? "Unavailable" : String(value)}
        </Badge>
      </div>
      <p className="mt-2 text-xs leading-5 text-slate-500">
        {value == null && !loading ? "No metric is available for this module yet." : "Connected to real ERP database data."}
      </p>
    </article>
  );
}

function ServiceHealth() {
  const [health, setHealth] = useState({ loading: true, data: null });

  useEffect(() => {
    let active = true;
    api.get("/health")
      .then(({ data }) => {
        if (active) setHealth({
          loading: false,
          data: isLocalDemoMode && data.status === "ok"
            ? { status: "ready", database: "local" }
            : data
        });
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

  let label = "Checking API...";
  let tone = "neutral";
  if (!health.loading) {
    if (health.data?.status === "ready" && health.data?.database === "connected") {
      label = "API ready - database connected";
      tone = "success";
    } else if (health.data?.status === "ready" && health.data?.database === "local") {
      label = "Local demo API ready";
      tone = "success";
    } else if (health.data?.database === "disconnected") {
      label = "API reached - database disconnected";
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

const dashboardMetrics = [
  ["users", "Total users"],
  ["activeUsers", "Active users"],
  ["employees", "Total employees"],
  ["activeEmployees", "Active employees"],
  ["customers", "Total customers"],
  ["inventory", "Total products"],
  ["sales", "Total sales"],
  ["purchases", "Total purchases"],
  ["totalRevenue", "Total revenue"],
  ["notifications", "Unread notifications"],
  ["auditRecords", "Audit records"]
];

function SalesTrendChart({ entries }) {
  const amounts = entries.map((entry) => Number(entry.revenue) || 0);
  const maximum = Math.max(...amounts, 1);
  return (
    <DashboardCard title="Sales revenue · last 6 months" icon="sales" description="Completed customer payments from the live ERP database.">
      {entries.some((entry) => Number(entry.revenue) > 0) ? (
        <div className="flex h-48 items-end gap-3 border-b border-slate-200 px-2 pt-5" role="img" aria-label="Monthly sales revenue chart">
          {entries.map((entry, index) => {
            const amount = amounts[index];
            const height = amount > 0 ? Math.max(8, (amount / maximum) * 100) : 0;
            return (
              <div className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2" key={entry.month}>
                <span className="sr-only">{entry.month}: {entry.revenue}</span>
                <div className="flex w-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-md bg-brand-500 transition-[height]"
                    style={{ height: `${height}%` }}
                    title={`${entry.month}: ${entry.revenue}`}
                  />
                </div>
                <span className="text-[11px] font-medium text-slate-500">{new Date(`${entry.month}-01T00:00:00`).toLocaleDateString(undefined, { month: "short" })}</span>
              </div>
            );
          })}
        </div>
      ) : <EmptyState title="No sales yet" description="Completed customer payments will appear here." icon="sales" />}
    </DashboardCard>
  );
}

function RecentTransactions({ items }) {
  return (
    <DashboardCard title="Recent transactions" icon="payments">
      {items.length ? (
        <ul className="divide-y divide-slate-100">
          {items.map((item) => (
            <li className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0" key={item.id}>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">{item.customer?.name || item.invoice?.customer?.name || item.supplier?.name || item.paymentNumber || item.orderNumber}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {item.paymentNumber || item.orderNumber} - {new Date(item.receivedAt || item.orderedAt).toLocaleDateString()}
                  {item.status && ` - ${item.status}`}
                </p>
              </div>
              {item.amount != null && <span className="shrink-0 text-sm font-semibold text-slate-900">{item.currency} {item.amount}</span>}
            </li>
          ))}
        </ul>
      ) : <EmptyState title="No recent transactions" description="Completed customer payments will appear here." icon="payments" />}
    </DashboardCard>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const location = useLocation();
  const roleMenu = getRoleMenu(user);
  const {
    data: dashboardData,
    isPending: dashboardLoading,
    error: dashboardError,
    refetch: refetchDashboard
  } = useQuery({
    queryKey: ["erp", "dashboard", user?.id, typeof user?.role === "string" ? user.role : user?.role?.slug],
    queryFn: async () => {
      if (!isLocalDemoMode) return (await api.get("/erp/dashboard/dashboard")).data;
      const { data } = await api.get("/dashboard");
      const cardKeys = {
        "Total Users": "users",
        "Active Users": "activeUsers",
        "Total Employees": "employees",
        "Total Customers": "customers",
        "Total Inventory": "inventory",
        "Total Sales": "sales",
        "Total Purchases": "purchases",
        "Revenue (Month)": "totalRevenue"
      };
      return {
        cards: Object.fromEntries(
          (data.cards || [])
            .filter(([label]) => cardKeys[label])
            .map(([label, value]) => [cardKeys[label], value])
        ),
        recentActivity: (data.activity || []).map((item, index) => ({
          ...item,
          id: `${item.created_at}-${index}`,
          actor: { username: item.actor_name },
          createdAt: item.created_at
        }))
      };
    }
  });

  if (!roleMenu) {
    return <p className="surface-card p-6 text-sm text-slate-600">No dashboard is configured for this role.</p>;
  }

  const firstName = user?.firstName || user?.username || "";
  const liveMetrics = dashboardMetrics.filter(([key]) => dashboardData?.cards?.[key] !== undefined);
  return (
    <div className="space-y-7">
      {location.state?.success && <Alert variant="success">{location.state.success}</Alert>}

      <DashboardHeader
        actions={<ServiceHealth />}
        description="Your role-specific Smart ERP overview. Cards and activity panels use live, permission-filtered database data."
        roleName={roleMenu.roleName}
        name={firstName}
      />

      {!isLocalDemoMode && <TaskDashboardSection roleMenu={roleMenu} />}

      {dashboardError && (
        <Alert variant="error" title="Dashboard data could not be loaded">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{getApiError(dashboardError)}</span>
            <button className="font-semibold underline" type="button" onClick={() => refetchDashboard()}>
              Try again
            </button>
          </div>
        </Alert>
      )}

      {(dashboardLoading || liveMetrics.length > 0) && (
        <section aria-labelledby="modules-heading" className="space-y-4">
          <div>
            <h2 id="modules-heading" className="text-xl font-bold tracking-tight text-slate-900">Workspace overview</h2>
            <p className="mt-1 text-sm text-slate-600">Live metrics from the modules authorized for your role.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {dashboardLoading
              ? dashboardMetrics.slice(0, 4).map(([, label]) => <ModuleCard key={label} label={label} value={null} loading />)
              : liveMetrics.map(([key, label]) => <ModuleCard key={key} label={label} value={dashboardData.cards[key]} loading={dashboardLoading} />)}
          </div>
        </section>
      )}

      {(dashboardData?.salesTrend || dashboardData?.finance) && (
        <section aria-labelledby="analytics-heading" className="space-y-4">
          <div>
            <h2 id="analytics-heading" className="text-xl font-bold tracking-tight text-slate-900">Analytics</h2>
            <p className="mt-1 text-sm text-slate-600">Financial and sales reporting from your authorized modules.</p>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {dashboardData?.salesTrend && <SalesTrendChart entries={dashboardData.salesTrend} />}
            {dashboardData?.finance && (
              <DashboardCard title="Financial summary" icon="finance">
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg bg-slate-50 p-4">
                    <dt className="text-sm font-medium text-slate-600">Recorded income</dt>
                    <dd className="mt-2 text-xl font-bold text-slate-900">{dashboardData.finance.income}</dd>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-4">
                    <dt className="text-sm font-medium text-slate-600">Recorded expenses</dt>
                    <dd className="mt-2 text-xl font-bold text-slate-900">{dashboardData.finance.expenses}</dd>
                  </div>
                </dl>
              </DashboardCard>
            )}
          </div>
        </section>
      )}

      {(dashboardData?.recentTransactions !== null && dashboardData?.recentTransactions !== undefined
        || dashboardData?.lowStock !== null && dashboardData?.lowStock !== undefined
        || dashboardData?.recentActivity !== null && dashboardData?.recentActivity !== undefined) && (
        <section className="grid gap-4 lg:grid-cols-2" aria-label="Live ERP activity">
          {dashboardData?.recentTransactions !== null && dashboardData?.recentTransactions !== undefined && <RecentTransactions items={dashboardData.recentTransactions} />}
          {dashboardData?.lowStock !== null && dashboardData?.lowStock !== undefined && (
            <DashboardCard title="Inventory overview" icon="inventory">
              {dashboardData.lowStock.length ? (
                <ul className="divide-y divide-slate-100">
                  {dashboardData.lowStock.map((alert) => (
                    <li className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0" key={alert.id}>
                      <span className="truncate text-sm font-semibold text-slate-800">{alert.item.name}</span>
                      <span className="shrink-0 text-xs font-medium text-amber-700">{alert.currentQty} / {alert.reorderLevel} at reorder</span>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState title="Inventory levels are healthy" description="Open stock alerts will appear here." icon="inventory" />}
            </DashboardCard>
          )}
          {dashboardData?.recentActivity !== null && dashboardData?.recentActivity !== undefined && (
            <DashboardCard title="Recent activities" icon="history">
              {dashboardData.recentActivity.length ? (
                <ul className="divide-y divide-slate-100">
                  {dashboardData.recentActivity.map((item) => (
                    <li className="py-3 first:pt-0 last:pb-0" key={item.id}>
                      <p className="text-sm font-semibold text-slate-800">{item.action}</p>
                      <p className="mt-1 text-xs text-slate-500">{item.actor?.username || "System"} · {new Date(item.createdAt).toLocaleString()}</p>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState title="No recent activities" description="Recent ERP actions will appear here." icon="history" />}
            </DashboardCard>
          )}
        </section>
      )}

    </div>
  );
}
