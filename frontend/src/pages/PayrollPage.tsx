import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api, getApiError } from "../services/api.ts";

const monthBounds = () => {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
};

const personName = (employee) => {
  const user = employee.user;
  const name = user ? `${user.firstName} ${user.lastName}`.trim() : "";
  return name || employee.employeeNumber;
};

export default function PayrollPage({ title, description, view = "runs" }) {
  const { user } = useAuth();
  const role = typeof user?.role === "string" ? user.role : user?.role?.slug;
  const canEditSalary = ["administrator", "hr_manager"].includes(role);
  const canRun = ["administrator", "hr_manager"].includes(role);
  const canApprove = ["administrator", "finance_accounting_officer"].includes(role);

  const [tab, setTab] = useState(view);
  const [salaries, setSalaries] = useState([]);
  const [runs, setRuns] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [period, setPeriod] = useState(() => monthBounds());
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [salaryResponse, runResponse] = await Promise.all([
        api.get("/payroll-runs/salaries").catch(() => ({ data: { items: [] } })),
        api.get("/payroll-runs")
      ]);
      setSalaries(salaryResponse.data.items);
      setRuns(runResponse.data.items);
    } catch (error) {
      setNotice({ type: "error", text: getApiError(error) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setTab(view); }, [view]);

  async function saveSalary(employee) {
    const baseSalary = drafts[employee.id];
    if (baseSalary === undefined || baseSalary === "") return;
    try {
      await api.put(`/payroll-runs/salaries/${employee.id}`, { baseSalary: String(baseSalary), currency: "ETB" });
      setNotice({ type: "success", text: `Salary saved for ${personName(employee)}.` });
      setDrafts((current) => { const next = { ...current }; delete next[employee.id]; return next; });
      await load();
    } catch (error) {
      setNotice({ type: "error", text: getApiError(error) });
    }
  }

  async function runPayroll() {
    setNotice(null);
    try {
      const response = await api.post("/payroll-runs", { periodStart: period.start, periodEnd: period.end });
      setNotice({ type: "success", text: `Payroll created for ${response.data.created} employee(s) as a draft.` });
      await load();
    } catch (error) {
      setNotice({ type: "error", text: getApiError(error) });
    }
  }

  async function approve(periodStart, periodEnd) {
    setNotice(null);
    try {
      const response = await api.post("/payroll-runs/approve", { periodStart, periodEnd });
      setNotice({
        type: "success",
        text: `Approved payroll for ${response.data.employees} employee(s).${response.data.journalPosted ? " Accounting entry posted." : " Accounting entry was not posted automatically (missing accounts 5100/2100/2200/2300 or closed period)."}`
      });
      await load();
    } catch (error) {
      setNotice({ type: "error", text: getApiError(error) });
    }
  }

  const periods = [...new Map(runs.map((run) => [`${run.periodStart}|${run.periodEnd}`, run])).values()];

  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description && <p className="text-sm text-slate-600">{description}</p>}
        <p className="mt-1 text-xs text-slate-500">
          Tax: Ethiopian employment income tax brackets (Proclamation 1395/2025). Pension: 7% employee, 11% employer. Confirm rates with the Ministry of Revenues before paying staff.
        </p>
      </header>

      {notice && (
        <div role="status" className={`rounded border p-3 text-sm ${notice.type === "error" ? "border-red-300 bg-red-50 text-red-800" : "border-green-300 bg-green-50 text-green-800"}`}>
          {notice.text}
        </div>
      )}

      <div className="flex gap-2">
        {[["salaries", "Salary structure"], ["runs", "Payroll runs"]].map(([key, label]) => (
          <button key={key} type="button" onClick={() => setTab(key)}
            className={`rounded px-3 py-1 text-sm ${tab === key ? "bg-blue-600 text-white" : "border"}`}>{label}</button>
        ))}
      </div>

      {tab === "salaries" && (
        <div className="overflow-x-auto rounded border bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50"><tr><th className="p-3">Employee</th><th className="p-3">Job title</th><th className="p-3">Monthly base salary (ETB)</th><th className="p-3" /></tr></thead>
            <tbody>
              {loading && <tr><td className="p-3" colSpan={4}>Loading…</td></tr>}
              {!loading && salaries.length === 0 && <tr><td className="p-3" colSpan={4}>No active employees found.</td></tr>}
              {salaries.map((employee) => (
                <tr key={employee.id} className="border-t">
                  <td className="p-3 font-medium">{personName(employee)}</td>
                  <td className="p-3">{employee.jobTitle || "—"}</td>
                  <td className="p-3">
                    {canEditSalary ? (
                      <input inputMode="decimal" className="rounded border p-1"
                        value={drafts[employee.id] ?? (employee.salaryStructure ? String(employee.salaryStructure.baseSalary) : "")}
                        onChange={(event) => setDrafts({ ...drafts, [employee.id]: event.target.value })} />
                    ) : (employee.salaryStructure ? String(employee.salaryStructure.baseSalary) : "—")}
                  </td>
                  <td className="p-3">{canEditSalary && <button type="button" onClick={() => saveSalary(employee)} className="rounded bg-blue-600 px-3 py-1 text-white">Save</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "runs" && (
        <>
          {canRun && (
            <div className="flex flex-wrap items-end gap-3 rounded border bg-white p-4">
              <label className="text-sm font-medium">Period start
                <input type="date" value={period.start} onChange={(event) => setPeriod({ ...period, start: event.target.value })} className="mt-1 block rounded border p-2" />
              </label>
              <label className="text-sm font-medium">Period end
                <input type="date" value={period.end} onChange={(event) => setPeriod({ ...period, end: event.target.value })} className="mt-1 block rounded border p-2" />
              </label>
              <button type="button" onClick={runPayroll} className="rounded bg-blue-600 px-4 py-2 text-white">Run payroll</button>
            </div>
          )}

          {canApprove && periods.some((run) => run.status === "draft") && (
            <div className="flex flex-wrap gap-2">
              {periods.filter((run) => run.status === "draft").map((run) => {
                const start = String(run.periodStart).slice(0, 10);
                const end = String(run.periodEnd).slice(0, 10);
                return <button key={`${start}${end}`} type="button" onClick={() => approve(start, end)} className="rounded bg-green-600 px-3 py-1 text-sm text-white">Approve and post {start} → {end}</button>;
              })}
            </div>
          )}

          <div className="overflow-x-auto rounded border bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50">
                <tr><th className="p-3">Period</th><th className="p-3">Employee</th><th className="p-3 text-right">Gross</th><th className="p-3 text-right">Income tax</th><th className="p-3 text-right">Pension (7%)</th><th className="p-3 text-right">Net pay</th><th className="p-3">Status</th></tr>
              </thead>
              <tbody>
                {loading && <tr><td className="p-3" colSpan={7}>Loading…</td></tr>}
                {!loading && runs.length === 0 && <tr><td className="p-3" colSpan={7}>No payroll has been run yet.</td></tr>}
                {runs.map((run) => {
                  const details = run.payslips?.[0]?.details || {};
                  return (
                    <tr key={run.id} className="border-t">
                      <td className="p-3">{String(run.periodStart).slice(0, 10)} → {String(run.periodEnd).slice(0, 10)}</td>
                      <td className="p-3">{personName(run.employee)}</td>
                      <td className="p-3 text-right">{String(run.grossPay)}</td>
                      <td className="p-3 text-right">{details.incomeTax ?? "—"}</td>
                      <td className="p-3 text-right">{details.pensionEmployee ?? "—"}</td>
                      <td className="p-3 text-right font-medium">{String(run.netPay)}</td>
                      <td className="p-3">{run.status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
