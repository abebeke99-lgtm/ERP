import { useEffect, useState } from "react";
import Alert from "../components/common/Alert.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import { api, getApiError } from "../services/api.ts";
import { useAuth } from "../context/AuthContext.jsx";

const EMPTY_FORM = { leaveTypeId: "", startDate: "", endDate: "", reason: "", supportingDocumentUrl: "" };

function formatDate(value) { return value ? new Date(value).toLocaleDateString() : "—"; }

export default function LeaveRequestsPage({ page, leaveAction = "mine" }) {
  const { user } = useAuth();
  const isManagement = page?.pageType === "leaveManagement";
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(leaveAction === "pending" ? "pending" : "");
  const [formOpen, setFormOpen] = useState(leaveAction === "create");
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  async function load(pageNumber = 1) {
    setLoading(true); setNotice(null);
    try {
      const endpoint = isManagement ? "/leave-requests" : "/leave-requests/my";
      const response = await api.get(endpoint, { params: { page: pageNumber, limit: 20, search: search || undefined, status: status || undefined } });
      setItems(response.data.items || []);
      setPagination(response.data.pagination || { page: 1, limit: 20, total: 0, pages: 1 });
      if (response.data.summary) setSummary(response.data.summary);
    } catch (error) { setNotice({ type: "error", message: getApiError(error) }); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    let active = true;
    const initialStatus = leaveAction === "pending" ? "pending" : "";
    setStatus(initialStatus);
    Promise.all([
      api.get("/leave-requests/types"),
      api.get(isManagement ? "/leave-requests" : "/leave-requests/my", {
        params: { status: initialStatus || undefined }
      })
    ])
      .then(([typesResponse, leavesResponse]) => {
        if (!active) return;
        setLeaveTypes(typesResponse.data.leaveTypes || []);
        setItems(leavesResponse.data.items || []);
        setPagination(leavesResponse.data.pagination || { page: 1, limit: 20, total: 0, pages: 1 });
        if (leavesResponse.data.summary) setSummary(leavesResponse.data.summary);
        setLoading(false);
      })
      .catch((error) => { if (active) { setNotice({ type: "error", message: getApiError(error) }); setLoading(false); } });
    return () => { active = false; };
  }, [isManagement, leaveAction]);

  async function submit(event) {
    event.preventDefault();
    setNotice(null);
    if (!form.leaveTypeId || !form.startDate || !form.endDate || form.reason.trim().length < 5) {
      setNotice({ type: "error", message: "Select a leave type, valid dates, and a reason of at least 5 characters." });
      return;
    }
    if (form.endDate < form.startDate) { setNotice({ type: "error", message: "End date must be on or after start date." }); return; }
    try {
      if (editingId) await api.put(`/leave-requests/${editingId}`, form);
      else await api.post("/leave-requests", form);
      setNotice({ type: "success", message: editingId ? "Leave request updated." : "Leave request submitted." });
      setEditingId(null); setForm(EMPTY_FORM); setFormOpen(false); await load(pagination.page);
    } catch (error) { setNotice({ type: "error", message: getApiError(error) }); }
  }

  function edit(item) {
    setEditingId(item.id);
    setForm({ leaveTypeId: item.leaveTypeId, startDate: item.startDate.slice(0, 10), endDate: item.endDate.slice(0, 10), reason: item.reason || "", supportingDocumentUrl: item.supportingDocumentUrl || "" });
    setFormOpen(true);
  }

  async function cancel(id) {
    if (!window.confirm("Cancel this pending leave request?")) return;
    try { await api.patch(`/leave-requests/${id}/cancel`); setNotice({ type: "success", message: "Leave request cancelled." }); await load(pagination.page); }
    catch (error) { setNotice({ type: "error", message: getApiError(error) }); }
  }

  async function decide(id, decision) {
    const remarks = window.prompt(`Optional remarks for ${decision} this request:`, "") || "";
    try { await api.patch(`/leave-requests/${id}/${decision}`, { remarks }); setNotice({ type: "success", message: `Leave request ${decision}.` }); await load(pagination.page); }
    catch (error) { setNotice({ type: "error", message: getApiError(error) }); }
  }

  const title = leaveAction === "pending" ? "Pending Leave Approvals" : isManagement ? "Leave Requests" : "My Leave Requests";
  const description = isManagement ? "Review and process employee leave requests within your authorized scope." : "View, create, edit, or cancel your employee leave requests.";

  return (
    <div>
      <header className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">{isManagement ? "HR workspace" : "Employee workspace"}</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{description}</p>
      </header>

      {notice && <div className="mb-5" role={notice.type === "error" ? "alert" : "status"}><Alert variant={notice.type}>{notice.message}</Alert></div>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Leave request summary">
        {[['Total Requests','total'],['Pending Requests','pending'],['Approved Requests','approved'],['Rejected Requests','rejected']].map(([label,key]) => (
          <article className="surface-card p-5" key={key}><p className="text-sm font-medium text-slate-600">{label}</p><p className="mt-2 text-3xl font-bold text-slate-900">{summary[key] ?? (key === 'total' ? pagination.total : 0)}</p></article>
        ))}
      </section>

      {!isManagement && (
        <div className="mt-6 flex justify-end"><button className="primary-button" type="button" onClick={() => { setEditingId(null); setForm(EMPTY_FORM); setFormOpen(true); }}>New Leave Request</button></div>
      )}

      {formOpen && !isManagement && (
        <section className="surface-card mt-5 p-5 sm:p-6" aria-labelledby="leave-form-heading">
          <h2 id="leave-form-heading" className="text-lg font-semibold text-slate-900">{editingId ? "Edit leave request" : "New leave request"}</h2>
          <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
            <label className="field-label">Leave Type<select className="form-input" required value={form.leaveTypeId} onChange={(event) => setForm({ ...form, leaveTypeId: event.target.value })}><option value="">Select leave type</option>{leaveTypes.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}</select></label>
            <div />
            <label className="field-label">Start Date<input className="form-input" required type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} /></label>
            <label className="field-label">End Date<input className="form-input" required type="date" min={form.startDate || undefined} value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} /></label>
            <label className="field-label sm:col-span-2">Reason<textarea className="form-input min-h-28" required minLength={5} maxLength={1000} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} /></label>
            <label className="field-label sm:col-span-2">Supporting document URL <span className="font-normal text-slate-500">(optional)</span><input className="form-input" type="url" maxLength={1000} value={form.supportingDocumentUrl} onChange={(event) => setForm({ ...form, supportingDocumentUrl: event.target.value })} /></label>
            <div className="flex gap-2 sm:col-span-2"><button className="primary-button" type="submit">{editingId ? "Update Request" : "Submit Request"}</button><button className="secondary-button" type="button" onClick={() => { setFormOpen(false); setEditingId(null); setForm(EMPTY_FORM); }}>Cancel</button></div>
          </form>
        </section>
      )}

      <section className="surface-card mt-6 overflow-hidden" aria-labelledby="leave-table-heading">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-end">
          <div className="flex-1"><h2 id="leave-table-heading" className="text-lg font-semibold text-slate-900">Leave request history</h2></div>
          <input className="form-input sm:w-64" type="search" placeholder="Search leave requests" value={search} onChange={(event) => setSearch(event.target.value)} />
          <select className="form-input sm:w-44" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{VALID_STATUSES.map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</select>
          <button className="secondary-button" type="button" onClick={() => load(1)} disabled={loading}>Filter</button>
        </div>

        {loading ? <p className="p-6 text-sm text-slate-500">Loading leave requests…</p> : items.length === 0 ? <div className="p-4"><EmptyState title="No leave requests" description="No leave requests match the current filters." icon="attendance" /></div> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead><tr>{['Request ID','Leave Type','Start Date','End Date','Total Days','Reason','Status','Submitted','Actions'].map((label) => <th className="border-b px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500" key={label}>{label}</th>)}</tr></thead>
            <tbody>{items.map((item) => <tr className="border-b last:border-0" key={item.id}><td className="px-4 py-3 font-mono text-xs text-slate-600">{item.id.slice(0,8)}</td><td className="px-4 py-3">{item.leaveType?.name || "—"}</td><td className="px-4 py-3">{formatDate(item.startDate)}</td><td className="px-4 py-3">{formatDate(item.endDate)}</td><td className="px-4 py-3">{item.totalDays}</td><td className="max-w-xs px-4 py-3"><span className="line-clamp-2">{item.reason}</span></td><td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">{item.status}</span></td><td className="px-4 py-3">{formatDate(item.createdAt)}</td><td className="px-4 py-3"><div className="flex flex-wrap gap-2"><button className="text-brand-700" type="button" onClick={async () => { try { const response = await api.get(`/leave-requests/${item.id}`); window.alert(`${response.data.item.leaveType?.name || "Leave"}\n${response.data.item.reason}\nStatus: ${response.data.item.status}`); } catch (error) { setNotice({ type: "error", message: getApiError(error) }); } }}>View</button>{!isManagement && item.status === "pending" && <><button className="text-brand-700" type="button" onClick={() => edit(item)}>Edit</button><button className="text-red-700" type="button" onClick={() => cancel(item.id)}>Cancel</button></>}{isManagement && item.status === "pending" && <><button className="text-emerald-700" type="button" onClick={() => decide(item.id, "approve")}>Approve</button><button className="text-red-700" type="button" onClick={() => decide(item.id, "reject")}>Reject</button></>}</div></td></tr>)}</tbody></table></div>
        )}
        <div className="flex items-center justify-between border-t px-4 py-3 text-sm"><span>{pagination.total} requests</span><div className="flex gap-2"><button className="secondary-button" disabled={pagination.page <= 1} onClick={() => load(pagination.page - 1)}>Previous</button><button className="secondary-button" disabled={pagination.page >= pagination.pages} onClick={() => load(pagination.page + 1)}>Next</button></div></div>
      </section>
    </div>
  );
}

const VALID_STATUSES = ["pending", "approved", "rejected", "cancelled"];
