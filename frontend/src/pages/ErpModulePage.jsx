import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Alert from "../components/common/Alert.jsx";
<<<<<<< HEAD
=======
import { useAuth } from "../context/AuthContext.jsx";
>>>>>>> a6ea6a1 (Update Smart ERP System)
import { api, getApiError } from "../services/api.ts";
import { getErpModuleSlug } from "../services/erpModule.js";

const MODULE_FIELDS = {
  budgets: ["name", "departmentId", "amount", "currency", "periodStart", "periodEnd", "status"],
  finance: ["reference", "amount", "currency", "receivedAt", "description"],
  cashflow: ["flowType", "category", "amount", "currency", "occurredAt", "description"],
  expenses: ["reference", "departmentId", "amount", "currency", "description", "incurredAt"],
  receivables: [],
  payables: [],
<<<<<<< HEAD
  accounting: ["code", "name", "type", "currency", "isActive"],
=======
  accounting: ["code", "name", "type", "currency", "isActive", "isCashAccount", "cashFlowCategory"],
>>>>>>> a6ea6a1 (Update Smart ERP System)
  audit: ["action", "resource", "resourceId", "changes"],
  employees: ["employeeNumber", "userId", "departmentId", "branchId", "jobTitle", "hireDate", "employmentStatus", "phone", "address"],
  employeeDocuments: [],
  attendance: ["employeeId", "workDate", "checkIn", "checkOut", "status", "notes"],
  leaveBalances: [],
  salaryStructures: [],
  payroll: [],
  payslips: [],
  inventory: ["sku", "name", "categoryId", "unitId", "description", "unitCost", "reorderLevel", "isActive"],
  products: ["sku", "name", "categoryId", "unitId", "description", "unitCost", "reorderLevel", "isActive"],
  stock: [],
  stockMovements: [],
  stockAdjustments: [],
  stockAlerts: ["status"],
  warehouses: ["name", "code", "branchId"],
  procurement: ["name", "email", "phone", "address", "status"],
  suppliers: ["name", "email", "phone", "address", "status"],
  purchaseRequests: ["requestNumber", "supplierId", "departmentId", "status", "requestedAt"],
  purchases: ["orderNumber", "supplierId", "status", "orderedAt"],
  quotations: ["number", "supplierId", "customerId", "amount", "currency", "status"],
  goodsReceiving: ["receiptNumber", "supplierId", "purchaseOrderId", "receivedAt", "status"],
  goodsIssues: ["status"],
  sales: ["orderNumber", "customerId", "status", "orderedAt"],
  deliveries: ["deliveryNumber", "salesOrderId", "deliveredAt", "status"],
  salesQuotations: ["quoteNumber", "customerId", "status", "total", "validUntil"],
  invoices: ["invoiceNumber", "customerId", "salesOrderId", "issuedAt", "dueAt", "total", "currency", "status"],
  supplierInvoices: ["invoiceNumber", "supplierId", "purchaseOrderId", "amount", "dueAt", "status"],
  payments: ["paymentNumber", "invoiceId", "customerId", "supplierId", "amount", "currency", "method", "receivedAt", "status"],
  customers: ["name", "email", "phone", "address", "categoryId"],
  notifications: ["title", "message", "type", "link", "readAt", "sourceTaskId", "dedupeKey"],
  reports: ["reportType", "parameters", "status"],
  settings: ["key", "value", "category", "isPublic"],
  journalEntries: ["entryNumber", "entryDate", "memo", "currency", "lines"],
  trialBalance: []
};
const REQUIRED_FIELDS = {
  budgets: ["name", "amount", "periodStart", "periodEnd"],
  cashflow: ["flowType", "category", "amount"],
  expenses: ["amount", "description"],
  accounting: ["code", "name", "type"],
  employees: ["employeeNumber"],
  inventory: ["sku", "name"],
  products: ["sku", "name"],
  warehouses: ["name", "code"],
  procurement: ["name"],
  suppliers: ["name"],
  purchases: ["orderNumber", "supplierId"],
  purchaseRequests: ["requestNumber"],
  quotations: ["number"],
  sales: ["orderNumber", "customerId"],
  deliveries: ["deliveryNumber", "salesOrderId"],
  invoices: ["invoiceNumber", "customerId", "total"],
  supplierInvoices: ["invoiceNumber", "supplierId", "amount"],
  payments: ["paymentNumber", "amount", "method"],
  customers: ["name"],
  notifications: ["title", "message"],
  reports: ["reportType"],
  settings: ["key", "value"],
  finance: ["amount"],
  journalEntries: ["entryNumber", "entryDate", "memo", "lines"]
};
const READ_ONLY_MODULES = new Set(["audit", "employeeDocuments", "leaveBalances", "salaryStructures", "payroll", "payslips", "stock", "stockMovements", "stockAdjustments", "stockAlerts", "goodsReceiving", "goodsIssues", "receivables", "payables", "trialBalance"]);
const APPEND_ONLY_MODULES = new Set(["payments"]);
const CREATE_ONLY_MODULES = new Set(["journalEntries"]);

function isDateField(field) {
  const normalized = field.toLowerCase();
  return normalized.endsWith("at") || normalized.endsWith("date") || normalized.endsWith("until") || normalized.startsWith("period");
}

function initialValues(fields) {
  return Object.fromEntries(fields.map((field) => [field, ""]));
}

<<<<<<< HEAD
export default function ErpModulePage({ title, description }) {
  const { pathname } = useLocation();
  const slug = getErpModuleSlug(pathname);
=======
export default function ErpModulePage({ title, description, moduleSlug }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const slug = moduleSlug || getErpModuleSlug(pathname);
  const resource = slug?.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`) || "";
  const permissions = Array.isArray(user?.permissions) ? new Set(user.permissions) : null;
  const hasPermission = (action) => !permissions || permissions.has(`${resource}:${action}`);
>>>>>>> a6ea6a1 (Update Smart ERP System)
  const fields = MODULE_FIELDS[slug] || [];
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [values, setValues] = useState(initialValues(fields));
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
<<<<<<< HEAD
=======
  const canEditModule = !READ_ONLY_MODULES.has(slug)
    && (hasPermission("create") || hasPermission("update"));
>>>>>>> a6ea6a1 (Update Smart ERP System)

  async function load(page = 1) {
    if (!slug) return;
    setLoading(true);
    setNotice(null);
    try {
      const endpoint = slug === "journalEntries"
        ? "/erp/accounting/journals"
        : slug === "trialBalance"
          ? "/erp/accounting/trial-balance"
          : `/erp/${slug}`;
      const { data } = await api.get(endpoint, { params: { page, limit: 20, search: search || undefined, status: status || undefined } });
      if (slug === "trialBalance") {
        const lines = data.lines || [];
        const filtered = search
          ? lines.filter((line) => `${line.account?.code || ""} ${line.account?.name || ""} ${line.currency || ""}`.toLowerCase().includes(search.toLowerCase()))
          : lines;
        setItems(filtered);
        setPagination({ page: 1, pages: 1, total: filtered.length });
      } else {
        setItems(data.items || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
      }
    } catch (error) { setNotice({ type: "error", message: getApiError(error) }); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    setValues(initialValues(fields));
    setEditingId(null);
    load(1);
  }, [slug]);

  function prepareValue(field, value) {
    if (value === "") return undefined;
<<<<<<< HEAD
    if (["isActive", "isPublic"].includes(field)) return value === "true";
=======
    if (["isActive", "isPublic", "isCashAccount"].includes(field)) return value === "true";
>>>>>>> a6ea6a1 (Update Smart ERP System)
    if (field === "parameters" || field === "value" || field === "changes") {
      try { return JSON.parse(value); } catch { return value; }
    }
    if (field === "lines") {
      try {
        const lines = JSON.parse(value);
        if (!Array.isArray(lines)) throw new TypeError("Journal lines must be a JSON array.");
        return lines;
      } catch {
        throw new TypeError("Journal lines must be valid JSON containing an array.");
      }
    }
    return value;
  }

  async function submit(event) {
    event.preventDefault();
<<<<<<< HEAD
=======
    if (!hasPermission(editingId ? "update" : "create")) {
      setNotice({ type: "error", message: "You do not have permission to change this module." });
      return;
    }
>>>>>>> a6ea6a1 (Update Smart ERP System)
    try {
      const data = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, prepareValue(key, value)]).filter(([, value]) => value !== undefined));
      if (slug === "journalEntries") await api.post("/erp/accounting/journals", data);
      else if (editingId) await api.patch(`/erp/${slug}/${editingId}`, data);
      else await api.post(`/erp/${slug}`, data);
      setNotice({ type: "success", message: editingId ? "Record updated." : "Record created." });
      setEditingId(null);
      setValues(initialValues(fields));
      await load(pagination.page);
    } catch (error) { setNotice({ type: "error", message: getApiError(error) }); }
  }

  function edit(item) {
<<<<<<< HEAD
=======
    if (!hasPermission("update")) return;
>>>>>>> a6ea6a1 (Update Smart ERP System)
    setEditingId(item.id);
    setValues(Object.fromEntries(fields.map((field) => {
      const value = item[field];
      if (value == null) return [field, ""];
      if (typeof value === "object") return [field, JSON.stringify(value)];
      return [field, isDateField(field) ? String(value).slice(0, 10) : String(value)];
    })));
  }

  async function updateJournal(id, action) {
<<<<<<< HEAD
    try {
      await api.post(`/erp/accounting/journals/${id}/${action}`);
      setNotice({ type: "success", message: `Journal entry ${action === "post" ? "posted" : "voided"}.` });
=======
    if (!hasPermission("update")) return;
    if (action === "reverse" && !window.confirm("Create and post an inverse journal entry? The original ledger entries will remain immutable.")) return;
    try {
      await api.post(`/erp/accounting/journals/${id}/${action}`);
      const message = action === "reverse" ? "Journal entry reversed."
        : action === "post" ? "Journal entry posted." : "Journal entry voided.";
      setNotice({ type: "success", message });
>>>>>>> a6ea6a1 (Update Smart ERP System)
      await load(pagination.page);
    } catch (error) { setNotice({ type: "error", message: getApiError(error) }); }
  }

  async function exportReport(format) {
    try {
      const response = await api.get(`/erp/reports/export/${format}`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.download = `smart-erp-report.${format === "xlsx" ? "xlsx" : format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) { setNotice({ type: "error", message: getApiError(error) }); }
  }

  async function remove(id) {
<<<<<<< HEAD
=======
    if (!hasPermission("delete")) return;
>>>>>>> a6ea6a1 (Update Smart ERP System)
    if (!window.confirm("Delete this record? This action cannot be undone.")) return;
    try { await api.delete(`/erp/${slug}/${id}`); setNotice({ type: "success", message: "Record deleted." }); await load(pagination.page); }
    catch (error) { setNotice({ type: "error", message: getApiError(error) }); }
  }

  if (!slug) return <Alert variant="error">This ERP module has no configured API mapping.</Alert>;
  const columns = items[0] ? Object.keys(items[0]).filter((key) => !["passwordHash", "password", "token", "refreshToken"].includes(key)).slice(0, 7) : fields.slice(0, 7);

  return (
    <div>
      <p className="sr-only">{title}: {description}</p>
      {notice && <div className="mt-5"><Alert variant={notice.type} title={notice.type === "success" ? "Success" : "Error"}>{notice.message}</Alert></div>}
<<<<<<< HEAD
      {slug === "reports" && <div className="mt-5 flex flex-wrap gap-2"><button className="secondary-button" type="button" onClick={() => exportReport("csv")}>Export CSV</button><button className="secondary-button" type="button" onClick={() => exportReport("xlsx")}>Export Excel</button><button className="secondary-button" type="button" onClick={() => exportReport("pdf")}>Export PDF</button></div>}
=======
      {slug === "reports" && hasPermission("export") && <div className="mt-5 flex flex-wrap gap-2"><button className="secondary-button" type="button" onClick={() => exportReport("csv")}>Export CSV</button><button className="secondary-button" type="button" onClick={() => exportReport("xlsx")}>Export Excel</button><button className="secondary-button" type="button" onClick={() => exportReport("pdf")}>Export PDF</button></div>}
>>>>>>> a6ea6a1 (Update Smart ERP System)
      <div className="surface-card mt-6 p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input className="form-input flex-1" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records" />
          {slug !== "trialBalance" && <input className="form-input sm:w-44" value={status} onChange={(event) => setStatus(event.target.value)} placeholder="Status filter" />}
          <button className="secondary-button" type="button" onClick={() => load(1)} disabled={loading}>Search</button>
        </div>
<<<<<<< HEAD
        <form className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" onSubmit={submit}>
=======
        {canEditModule && <form className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" onSubmit={submit}>
>>>>>>> a6ea6a1 (Update Smart ERP System)
          {fields.map((field) => (
            <label className="field-label" key={field}>{field}
              {field === "description" || field === "address" || field === "message" || field === "memo" || field === "lines" ? (
                <textarea className="form-input min-h-24" required={!editingId && REQUIRED_FIELDS[slug]?.includes(field)} placeholder={field === "lines" ? '[{"accountId":"...","debit":"10.00","credit":"0"},{"accountId":"...","debit":"0","credit":"10.00"}]' : undefined} value={values[field]} onChange={(event) => setValues({ ...values, [field]: event.target.value })} />
<<<<<<< HEAD
              ) : ["isActive", "isPublic"].includes(field) ? (
                <select className="form-input" value={values[field]} onChange={(event) => setValues({ ...values, [field]: event.target.value })}>
                  <option value="">Not set</option><option value="true">True</option><option value="false">False</option>
                </select>
=======
              ) : ["isActive", "isPublic", "isCashAccount"].includes(field) ? (
                <select className="form-input" value={values[field]} onChange={(event) => setValues({ ...values, [field]: event.target.value })}>
                  <option value="">Not set</option><option value="true">True</option><option value="false">False</option>
                </select>
              ) : field === "cashFlowCategory" ? (
                <select className="form-input" value={values[field]} onChange={(event) => setValues({ ...values, [field]: event.target.value })}>
                  <option value="">Unclassified</option><option value="operating">Operating</option><option value="investing">Investing</option><option value="financing">Financing</option>
                </select>
>>>>>>> a6ea6a1 (Update Smart ERP System)
              ) : (
                <input
                  className="form-input"
                  maxLength={["description", "address"].includes(field) ? 1000 : 254}
                  required={!editingId && REQUIRED_FIELDS[slug]?.includes(field)}
                  type={isDateField(field) ? "date" : ["amount", "total", "unitCost", "reorderLevel"].includes(field) ? "number" : field === "email" ? "email" : "text"}
                  min={["amount", "total", "unitCost", "reorderLevel"].includes(field) ? "0" : undefined}
                  step={["amount", "total", "unitCost", "reorderLevel"].includes(field) ? "0.000001" : undefined}
                  value={values[field]}
                  onChange={(event) => setValues({ ...values, [field]: event.target.value })}
                />
              )}
            </label>
          ))}
<<<<<<< HEAD
          {!READ_ONLY_MODULES.has(slug) && <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
            <button className="primary-button" type="submit">{editingId ? "Update record" : "Create record"}</button>
            {editingId && <button className="secondary-button" type="button" onClick={() => { setEditingId(null); setValues(initialValues(fields)); }}>Cancel</button>}
          </div>}
        </form>
=======
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
            {hasPermission(editingId ? "update" : "create") && <button className="primary-button" type="submit">{editingId ? "Update record" : "Create record"}</button>}
            {editingId && <button className="secondary-button" type="button" onClick={() => { setEditingId(null); setValues(initialValues(fields)); }}>Cancel</button>}
          </div>
        </form>}
>>>>>>> a6ea6a1 (Update Smart ERP System)
      </div>
      <div className="surface-card mt-6 overflow-x-auto">
        {loading ? <p className="p-6 text-sm text-slate-500">Loading records…</p> : items.length === 0 ? <p className="p-6 text-sm text-slate-500">No records found.</p> : (
          <table className="w-full text-left text-sm"><thead><tr>{columns.map((column) => <th className="border-b px-4 py-3 text-xs uppercase text-slate-500" key={column}>{column}</th>)}<th className="border-b px-4 py-3">Actions</th></tr></thead>
<<<<<<< HEAD
          <tbody>{items.map((item) => <tr className="border-b last:border-0" key={item.id}> {columns.map((column) => <td className="max-w-xs px-4 py-3 text-slate-700" key={column}><span className="line-clamp-2">{item[column] == null ? "—" : typeof item[column] === "object" ? JSON.stringify(item[column]) : String(item[column])}</span></td>)}<td className="px-4 py-3">{slug === "journalEntries" ? item.status === "draft" && <><button className="mr-3 text-brand-700" onClick={() => updateJournal(item.id, "post")}>Post</button><button className="text-red-700" onClick={() => updateJournal(item.id, "void")}>Void</button></> : !READ_ONLY_MODULES.has(slug) && !APPEND_ONLY_MODULES.has(slug) && !CREATE_ONLY_MODULES.has(slug) && <><button className="mr-3 text-brand-700" onClick={() => edit(item)}>Edit</button><button className="text-red-700" onClick={() => remove(item.id)}>Delete</button></>}</td></tr>)}</tbody></table>
=======
          <tbody>{items.map((item) => <tr className="border-b last:border-0" key={item.id}>{columns.map((column) => <td className="max-w-xs px-4 py-3 text-slate-700" key={column}><span className="line-clamp-2">{item[column] == null ? "—" : typeof item[column] === "object" ? JSON.stringify(item[column]) : String(item[column])}</span></td>)}<td className="px-4 py-3">{slug === "journalEntries" ? hasPermission("update") && <>{item.status === "draft" && <><button className="mr-3 text-brand-700" onClick={() => updateJournal(item.id, "post")}>Post</button><button className="mr-3 text-red-700" onClick={() => updateJournal(item.id, "void")}>Void</button></>}{item.status === "posted" && <button className="text-red-700" onClick={() => updateJournal(item.id, "reverse")}>Reverse</button>}</> : !READ_ONLY_MODULES.has(slug) && !APPEND_ONLY_MODULES.has(slug) && !CREATE_ONLY_MODULES.has(slug) && <>{hasPermission("update") && <button className="mr-3 text-brand-700" onClick={() => edit(item)}>Edit</button>}{hasPermission("delete") && <button className="text-red-700" onClick={() => remove(item.id)}>Delete</button>}</>}</td></tr>)}</tbody></table>
>>>>>>> a6ea6a1 (Update Smart ERP System)
        )}
        <div className="flex items-center justify-between border-t px-4 py-3 text-sm"><span>{pagination.total} records</span><div className="flex gap-2"><button className="secondary-button" disabled={pagination.page <= 1} onClick={() => load(pagination.page - 1)}>Previous</button><button className="secondary-button" disabled={pagination.page >= pagination.pages} onClick={() => load(pagination.page + 1)}>Next</button></div></div>
      </div>
    </div>
  );
}
