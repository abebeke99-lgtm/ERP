import { useEffect, useMemo, useState } from "react";
import Alert from "../components/common/Alert";
import { useAuth } from "../context/AuthContext";
import { api, getApiError } from "../services/api.ts";

const REPORTS = [
  { key: "ledger", resource: "general_ledger", label: "General ledger" },
  { key: "trial-balance", resource: "trial_balance", label: "Trial balance" },
  { key: "balance-sheet", resource: "financial_statements", label: "Balance sheet" },
  { key: "income-statement", resource: "financial_statements", label: "Income statement" },
  { key: "cash-flow", resource: "financial_statements", label: "Cash flow" },
  { key: "periods", resource: "financial_periods", label: "Financial periods" }
];

function today() {
  return new Date().toISOString().slice(0, 10);
}

function initialStartDate() {
  return `${today().slice(0, 4)}-01-01`;
}

function showValue(value) {
  if (value == null || value === "") return "—";
  if (Array.isArray(value)) return value.map(showValue).join(", ");
  if (typeof value === "object") {
    if (value.code && value.name) return `${value.code} — ${value.name}`;
    if (value.name) return value.name;
    return JSON.stringify(value);
  }
  return String(value);
}

function quoteCsv(value) {
  return `"${showValue(value).replace(/"/g, '""')}"`;
}

export default function FinancialReportsPage({ title, description, report: initialReport }) {
  const { user } = useAuth();
  const permissions = useMemo(() => new Set(Array.isArray(user?.permissions) ? user.permissions : []), [user?.permissions]);
  const availableReports = REPORTS.filter(({ resource }) => permissions.has(`${resource}:read`));
  const selectedReport = REPORTS.find((item) => item.key === initialReport);
  const [selectedKey, setSelectedKey] = useState(selectedReport?.key || availableReports[0]?.key || "");
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState([]);
  const [summary, setSummary] = useState(null);
  const [unclassifiedAccounts, setUnclassifiedAccounts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(today);
  const [currency, setCurrency] = useState("");
  const [status, setStatus] = useState("");
  const [periodForm, setPeriodForm] = useState({ name: "", startDate: initialStartDate(), endDate: today() });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const active = availableReports.find((item) => item.key === selectedKey);
  const canCreatePeriod = permissions.has("financial_periods:create");
  const canClosePeriod = permissions.has("financial_periods:close");

  async function load(page = 1, report = active) {
    if (!report) return;
    setLoading(true);
    setNotice(null);
    try {
      let data;
      if (report.key === "periods") {
        ({ data } = await api.get("/erp/accounting/periods", {
          params: { page, limit: 20, search: search || undefined, status: status || undefined }
        }));
        setRows(data.items || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
        setTotals([]);
        setSummary(null);
        setUnclassifiedAccounts([]);
        return;
      }
      if (report.key === "ledger") {
        ({ data } = await api.get("/erp/accounting/ledger", {
          params: { page, limit: 20, search: search || undefined, startDate: startDate || undefined, endDate: endDate || undefined, currency: currency || undefined }
        }));
        setRows(data.items || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
        setTotals([]);
        setSummary(null);
        setUnclassifiedAccounts([]);
        return;
      }
      if (report.key === "trial-balance") {
        ({ data } = await api.get("/erp/accounting/trial-balance", {
          params: { asOfDate: endDate || undefined }
        }));
        const filtered = (data.lines || []).filter((line) => {
          const text = `${line.account?.code || ""} ${line.account?.name || ""} ${line.currency || ""}`.toLowerCase();
          return (!search || text.includes(search.toLowerCase()))
            && (!currency || line.currency === currency);
        });
        setRows(filtered);
        setPagination({ page: 1, pages: 1, total: filtered.length });
        setSummary({ balanced: data.balanced, totalDebits: data.totalDebits, totalCredits: data.totalCredits });
        setTotals([]);
        setUnclassifiedAccounts([]);
        return;
      }
      const params: {
        startDate?: string;
        endDate?: string;
        currency?: string;
        asOfDate?: string;
      } = {
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        currency: currency || undefined
      };
      if (report.key === "balance-sheet") {
        params.asOfDate = endDate || undefined;
        delete params.startDate;
        delete params.endDate;
      }
      ({ data } = await api.get(`/erp/accounting/statements/${report.key}`, { params }));
      const reportRows = report.key === "cash-flow"
        ? (data.transactions?.length ? data.transactions : data.categories || [])
        : data.lines || [];
      setRows(reportRows);
      setPagination({ page: 1, pages: 1, total: reportRows.length });
      setTotals(data.totals || []);
      setSummary(null);
      setUnclassifiedAccounts(data.unclassifiedAccounts || []);
    } catch (error) {
      setNotice({ type: "error", message: getApiError(error) });
      setRows([]);
      setTotals([]);
      setSummary(null);
      setUnclassifiedAccounts([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!availableReports.some((item) => item.key === selectedKey)) {
      setSelectedKey(availableReports[0]?.key || "");
    }
  }, [availableReports, selectedKey]);

  useEffect(() => {
    if (active) load(1, active);
  }, [selectedKey]);

  async function exportCsv() {
    if (!active) return;
    setNotice(null);
    try {
      let allRows = rows;
      if (["ledger", "periods"].includes(active.key)) {
        if (pagination.total > 10000) throw new Error("Export is limited to 10,000 rows. Refine the filters and try again.");
        allRows = [];
        const pages = Math.ceil(pagination.total / 100);
        for (let page = 1; page <= pages; page += 1) {
          const endpoint = active.key === "ledger" ? "/erp/accounting/ledger" : "/erp/accounting/periods";
          const params = active.key === "ledger"
            ? { page, limit: 100, search: search || undefined, startDate: startDate || undefined, endDate: endDate || undefined, currency: currency || undefined }
            : { page, limit: 100, search: search || undefined, status: status || undefined };
          const { data } = await api.get(endpoint, { params });
          allRows.push(...(data.items || []));
        }
      }
      const columns = [...new Set(allRows.flatMap((row) => Object.keys(row)))];
      const csv = [columns.map(quoteCsv).join(","), ...allRows.map((row) => columns.map((column) => quoteCsv(row[column])).join(","))].join("\r\n");
      const url = window.URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `finance-${active.key}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : getApiError(error) });
    }
  }

  async function submitPeriod(event) {
    event.preventDefault();
    if (!canCreatePeriod) return;
    setSaving(true);
    setNotice(null);
    try {
      await api.post("/erp/accounting/periods", periodForm);
      setPeriodForm({ name: "", startDate: initialStartDate(), endDate: today() });
      await load(1, active);
      setNotice({ type: "success", message: "Financial period created." });
    } catch (error) {
      setNotice({ type: "error", message: getApiError(error) });
    } finally {
      setSaving(false);
    }
  }

  async function closePeriod(period) {
    if (!canClosePeriod || period.status !== "open") return;
    if (!window.confirm(`Close "${period.name}"? New journal entries cannot be posted in this period.`)) return;
    setSaving(true);
    setNotice(null);
    try {
      await api.post(`/erp/accounting/periods/${period.id}/close`);
      await load(pagination.page, active);
      setNotice({ type: "success", message: `Financial period "${period.name}" closed.` });
    } catch (error) {
      setNotice({ type: "error", message: getApiError(error) });
    } finally {
      setSaving(false);
    }
  }

  if (!availableReports.length) {
    return <Alert variant="error">No financial reporting read permission is assigned to this account.</Alert>;
  }

  const columns = rows[0] ? Object.keys(rows[0]).filter((key) => key !== "id").slice(0, 8) : [];
  const isPeriodView = active?.key === "periods";
  const isDateRange = !isPeriodView && active?.key !== "balance-sheet" && active?.key !== "trial-balance";

  return (
    <div>
      <p className="sr-only">{title}: {description}</p>
      {notice && <div className="mt-5"><Alert variant={notice.type} title={notice.type === "success" ? "Completed" : "Error"}>{notice.message}</Alert></div>}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Financial reports">
        {availableReports.map((item) => <button className={selectedKey === item.key ? "primary-button" : "secondary-button"} key={item.key} type="button" role="tab" aria-selected={selectedKey === item.key} onClick={() => setSelectedKey(item.key)}>{item.label}</button>)}
      </div>
      {isPeriodView && canCreatePeriod && <form className="surface-card mt-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={submitPeriod}>
        <label className="field-label">Period name<input className="form-input" required maxLength={80} value={periodForm.name} onChange={(event) => setPeriodForm({ ...periodForm, name: event.target.value })} /></label>
        <label className="field-label">Start date<input className="form-input" required type="date" value={periodForm.startDate} onChange={(event) => setPeriodForm({ ...periodForm, startDate: event.target.value })} /></label>
        <label className="field-label">End date<input className="form-input" required type="date" value={periodForm.endDate} onChange={(event) => setPeriodForm({ ...periodForm, endDate: event.target.value })} /></label>
        <div className="flex items-end"><button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : "Create period"}</button></div>
      </form>}
      <div className="surface-card mt-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        {isDateRange && <label className="field-label">From<input className="form-input" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>}
        {!isPeriodView && <label className="field-label">{active?.key === "balance-sheet" || active?.key === "trial-balance" ? "As of" : "To"}<input className="form-input" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>}
        {!isPeriodView && active?.key !== "trial-balance" && <label className="field-label">Currency<input className="form-input uppercase" maxLength={3} value={currency} onChange={(event) => setCurrency(event.target.value.toUpperCase())} placeholder="All" /></label>}
        {active?.key !== "cash-flow" && active?.key !== "balance-sheet" && <label className="field-label flex-1">Search<input className="form-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search account or journal" /></label>}
        {isPeriodView && <label className="field-label">Status<select className="form-input" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All periods</option><option value="open">Open</option><option value="closed">Closed</option></select></label>}
        <button className="secondary-button" type="button" disabled={loading} onClick={() => load(1)}>Run report</button>
        <button className="secondary-button" type="button" disabled={loading || rows.length === 0} onClick={exportCsv}>Export CSV</button>
        <button className="secondary-button" type="button" onClick={() => window.print()}>Print</button>
      </div>
      {summary && <p className="mt-4 text-sm text-slate-700">Trial balance {summary.balanced ? "balances" : "does not balance"}: debit {summary.totalDebits}, credit {summary.totalCredits}</p>}
      {unclassifiedAccounts.length > 0 && <div className="mt-4"><Alert variant="warning" title="Unclassified accounts">{unclassifiedAccounts.length} account/currency balances are excluded from this statement. Ask an administrator to review legacy account classifications before relying on these totals.</Alert></div>}
      {totals.length > 0 && <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{totals.map((item) => (
        <div className="surface-card p-4 text-sm" key={item.currency}>
          <strong>{item.currency}</strong>
          <div className="mt-2 grid grid-cols-2 gap-1">{Object.entries(item).filter(([key]) => key !== "currency").map(([key, value]) => <span className="contents" key={key}><span className="capitalize text-slate-500">{key.replace(/([A-Z])/g, " $1")}</span><span className="text-right font-medium">{String(value)}</span></span>)}</div>
        </div>
      ))}</div>}
      <div className="surface-card mt-5 overflow-x-auto">
        {loading ? <p className="p-6 text-sm text-slate-500">Loading financial data…</p> : rows.length === 0 ? <p className="p-6 text-sm text-slate-500">No financial records found for this period.</p> : (
          <table className="w-full text-left text-sm">
            <thead><tr>{columns.map((column) => <th className="border-b px-4 py-3 text-xs uppercase text-slate-500" key={column}>{column.replace(/([A-Z])/g, " $1")}</th>)}{isPeriodView && <th className="border-b px-4 py-3">Actions</th>}</tr></thead>
            <tbody>{rows.map((row, index) => <tr className="border-b last:border-0" key={row.id || `${row.entryNumber || row.account?.code || row.category}-${index}`}>{columns.map((column) => <td className="max-w-xs px-4 py-3 text-slate-700" key={column}><span className="line-clamp-2">{showValue(row[column])}</span></td>)}{isPeriodView && <td className="px-4 py-3">{canClosePeriod && row.status === "open" && <button className="text-red-700 disabled:opacity-50" type="button" disabled={saving} onClick={() => closePeriod(row)}>Close period</button>}</td>}</tr>)}</tbody>
          </table>
        )}
        {["ledger", "periods"].includes(active?.key) && <div className="flex items-center justify-between border-t px-4 py-3 text-sm"><span>{pagination.total} records</span><div className="flex gap-2"><button className="secondary-button" type="button" disabled={loading || pagination.page <= 1} onClick={() => load(pagination.page - 1)}>Previous</button><button className="secondary-button" type="button" disabled={loading || pagination.page >= pagination.pages} onClick={() => load(pagination.page + 1)}>Next</button></div></div>}
      </div>
    </div>
  );
}
