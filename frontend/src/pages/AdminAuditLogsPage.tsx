import { useEffect, useState } from "react";
import Alert from "../components/common/Alert";
import Button from "../components/common/Button";
import InputField from "../components/common/InputField";
import PageHeader from "../components/common/PageHeader";
import Pagination from "../components/common/Pagination";
import DataTable from "../components/DataTable";
import EmptyState from "../components/common/EmptyState";
import FeedbackMessage from "../components/FeedbackMessage";
import Loader from "../components/Loader";
import { getApiError } from "../services/api.ts";
import { listAdminAuditLogs } from "../services/adminService.ts";

function actorName(log: { actor?: { name?: string; firstName?: string; lastName?: string; username?: string | null; email?: string } | null; actorRole?: string }) {
  const a = log?.actor;
  if (!a) return "System";
  return a.name || [a.firstName, a.lastName].filter(Boolean).join(" ") || a.username || a.email || "Unknown";
}

function when(value: string) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString();
}

export default function AdminAuditLogsPage({ page }: { page: { label: string } }) {
  const [logs, setLogs] = useState<Array<{ id: string; occurredAt: string; action: string; resource: string; resourceId?: string | null; requestId?: string | null; actorRole?: string; actor?: { name?: string; firstName?: string; lastName?: string; username?: string | null; email?: string } | null }>>([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 0, total: 0 });
  const [currentPage, setCurrentPage] = useState(1);
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [resource, setResource] = useState("");
  const [action, setAction] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    listAdminAuditLogs({ page: currentPage, limit: 20, q: q || undefined, resource: resource || undefined, action: action || undefined })
      .then((result) => {
        if (!active) return;
        setLogs(result.logs || []);
        setPagination(result.pagination || { page: 1, pages: 0, total: 0 });
      })
      .catch((e) => { if (active) setError(getApiError(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [action, currentPage, q, resource]);

  const rows = logs.map((log) => ({
    id: log.id,
    time: when(log.occurredAt),
    actor: <div><p className="font-medium text-slate-800">{actorName(log)}</p><p className="text-xs text-slate-500">{log.actorRole || "—"}</p></div>,
    action: <span className="font-mono text-xs text-slate-700">{log.action}</span>,
    resource: <div><p className="text-sm text-slate-800">{log.resource}</p><p className="text-xs text-slate-500">{log.resourceId || "—"}</p></div>,
    request: log.requestId || "—"
  }));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Administrator / audit" title={page.label} description="Review administrative actions and security-relevant changes. Entries are recorded by the backend." />
      {error && <FeedbackMessage>{error}</FeedbackMessage>}
      <section className="surface-card p-4 sm:p-5">
        <form className="grid gap-3 md:grid-cols-4 md:items-end" onSubmit={(e) => { e.preventDefault(); setCurrentPage(1); setQ(qInput.trim()); }}>
          <InputField id="audit-q" label="Search" value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Action, resource, role, ID" />
          <InputField id="audit-resource" label="Resource" value={resource} onChange={(e) => { setCurrentPage(1); setResource(e.target.value); }} placeholder="e.g. admin_role" />
          <InputField id="audit-action" label="Action" value={action} onChange={(e) => { setCurrentPage(1); setAction(e.target.value); }} placeholder="e.g. admin.role_updated" />
          <div className="flex gap-2">
            <Button type="submit">Apply</Button>
            <Button type="button" variant="secondary" onClick={() => { setQInput(""); setQ(""); setResource(""); setAction(""); setCurrentPage(1); }}>Clear</Button>
          </div>
        </form>
      </section>
      <section aria-busy={loading} className="surface-card p-4 sm:p-5">
        <div className="mb-4 text-sm text-slate-500">{loading ? "Loading audit logs..." : `${pagination.total} entr${pagination.total === 1 ? "y" : "ies"}`}</div>
        {loading ? <Loader label="Loading audit logs..." /> : logs.length === 0 ? (
          <EmptyState title="No audit logs" description="No audit entries match the current filters." icon="audit" />
        ) : (
          <DataTable columns={[{ key: "time", label: "Time" }, { key: "actor", label: "Actor" }, { key: "action", label: "Action" }, { key: "resource", label: "Resource / ID" }, { key: "request", label: "Request ID" }]} rows={rows} pageSize={100} searchable={false} />
        )}
        {!loading && pagination.pages > 1 && <Pagination currentPage={pagination.page} totalPages={pagination.pages} onPageChange={setCurrentPage} className="mt-4" />}
      </section>
    </div>
  );
}
