import { useEffect, useState } from "react";
import Alert from "../components/common/Alert.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import PageHeader from "../components/common/PageHeader.jsx";
import { api, getApiError } from "../services/api.ts";

export default function LeaveTypesPage({ page }) {
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/leave-requests/types")
      .then(({ data }) => {
        if (active) setLeaveTypes(data.leaveTypes || []);
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        description={page.description}
        eyebrow="HR workspace"
        title={page.label}
      />
      {error && <Alert variant="error">{error}</Alert>}
      <section className="surface-card overflow-hidden" aria-busy={loading} aria-label="Leave types">
        {loading ? (
          <p className="p-6 text-sm text-slate-500" role="status">Loading leave types…</p>
        ) : leaveTypes.length === 0 ? (
          <div className="p-4">
            <EmptyState title="No leave types configured" description="Leave types will appear here when configured." icon="attendance" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead>
                <tr>
                  <th className="border-b px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Leave type</th>
                  <th className="border-b px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Annual allowance</th>
                  <th className="border-b px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Paid</th>
                </tr>
              </thead>
              <tbody>
                {leaveTypes.map((leaveType) => (
                  <tr className="border-b last:border-0" key={leaveType.id}>
                    <td className="px-4 py-3 font-medium text-slate-800">{leaveType.name}</td>
                    <td className="px-4 py-3 text-slate-600">{leaveType.daysPerYear ?? "No fixed allowance"}</td>
                    <td className="px-4 py-3 text-slate-600">{leaveType.isPaid ? "Paid" : "Unpaid"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
