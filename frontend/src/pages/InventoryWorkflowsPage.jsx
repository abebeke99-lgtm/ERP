import { useEffect, useMemo, useState } from "react";
import Alert from "../components/common/Alert.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api, getApiError } from "../services/api.ts";

const WORKFLOWS = [
  { key: "receipts", resource: "goods_receiving", label: "Receiving", endpoint: "/stock/receipts", createAction: "create", postAction: "approve", postLabel: "Post receipt", status: true, warehouseFilter: true, form: ["receiptNumber", "supplierId", "purchaseOrderId", "warehouseId", "items"] },
  { key: "issues", resource: "goods_issues", label: "Issuing", endpoint: "/stock/issues", createAction: "create", postAction: "approve", postLabel: "Post issue", status: true, warehouseFilter: true, form: ["issueNumber", "warehouseId", "items"] },
  { key: "transfers", resource: "stock_transfers", label: "Transfers", endpoint: "/stock/transfers", createAction: "create", postAction: "approve", postLabel: "Post transfer", status: true, form: ["reference", "fromWarehouseId", "toWarehouseId", "items"] },
  { key: "adjustments", resource: "stock_adjustments", label: "Adjustments", endpoint: "/stock/adjustments", createAction: "create", immediate: true, warehouseFilter: true, form: ["itemId", "warehouseId", "quantity", "reason"] },
  { key: "returns", resource: "stock_returns", label: "Returns", endpoint: "/stock/returns", createAction: "create", postAction: "approve", postLabel: "Post return", status: true, warehouseFilter: true, form: ["returnNumber", "returnType", "warehouseId", "reason", "items"] },
  { key: "movements", resource: "stock_movements", label: "Movement history", endpoint: "/stock/movements", warehouseFilter: true },
  { key: "valuation", resource: "stock_valuation", label: "Valuation", endpoint: "/stock/valuation", warehouseFilter: true }
];

function emptyForm(workflow) {
  const form = Object.fromEntries((workflow.form || []).map((field) => [field, ""]));
  if (workflow.form?.includes("items")) form.items = [{ itemId: "", quantity: "" }];
  return form;
}

function displayValue(value) {
  if (value == null || value === "") return "—";
  if (Array.isArray(value)) return value.map(displayValue).join(", ");
  if (typeof value === "object") {
    if (value.sku && value.name) return `${value.sku} — ${value.name}`;
    if (value.name && value.code) return `${value.name} (${value.code})`;
    if (value.name) return value.name;
    return JSON.stringify(value);
  }
  return String(value);
}

function csvCell(value) {
  return `"${displayValue(value).replace(/"/g, '""')}"`;
}

export default function InventoryWorkflowsPage({ title, description, workflow: initialWorkflow }) {
  const { user } = useAuth();
  const permissions = useMemo(() => new Set(Array.isArray(user?.permissions) ? user.permissions : []), [user?.permissions]);
  const availableWorkflows = WORKFLOWS.filter((item) => permissions.has(`${item.resource}:read`));
  const preferred = WORKFLOWS.find((item) => item.key === initialWorkflow || item.resource === initialWorkflow);
  const [selectedKey, setSelectedKey] = useState(preferred?.key || availableWorkflows[0]?.key || "");
  const [rows, setRows] = useState([]);
  const [catalog, setCatalog] = useState({ items: [], warehouses: [], suppliers: [], purchaseOrders: [] });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [adjustmentKey, setAdjustmentKey] = useState(() => window.crypto.randomUUID());
  const active = availableWorkflows.find((item) => item.key === selectedKey);
  const canCreate = active?.key === "returns"
    ? ["stock_returns:create", "customer_returns:create", "supplier_returns:create"].some((permission) => permissions.has(permission))
    : Boolean(active?.createAction && permissions.has(`${active.resource}:${active.createAction}`));
  const canPost = Boolean(active?.postAction && permissions.has(`${active.resource}:${active.postAction}`));

  async function load(page = 1, workflow = active) {
    if (!workflow) return;
    setLoading(true);
    setNotice(null);
    try {
      const { data } = await api.get(workflow.endpoint, {
        params: {
          page,
          limit: 20,
          search: search || undefined,
          status: workflow.status && status ? status : undefined,
          warehouseId: workflow.warehouseFilter && warehouseId ? warehouseId : undefined
        }
      });
      setRows(data.items || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (error) {
      setNotice({ type: "error", message: getApiError(error) });
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!availableWorkflows.some((item) => item.key === selectedKey)) {
      setSelectedKey(availableWorkflows[0]?.key || "");
    }
  }, [availableWorkflows, selectedKey]);

  useEffect(() => {
    if (active) {
      setForm(emptyForm(active));
      setSearch("");
      setStatus("");
      setWarehouseId("");
      load(1, active);
    } else {
      setRows([]);
    }
  }, [selectedKey]);

  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;
    api.get("/stock/catalog")
      .then(({ data }) => {
        if (!cancelled) setCatalog(data);
      })
      .catch((error) => {
        if (!cancelled) setNotice({ type: "error", message: getApiError(error) });
      });
    return () => { cancelled = true; };
  }, [active?.key]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateLine(index, field, value) {
    setForm((current) => ({
      ...current,
      items: current.items.map((line, lineIndex) => lineIndex === index ? { ...line, [field]: value } : line)
    }));
  }

  async function submit(event) {
    event.preventDefault();
    if (!active || !canCreate) return;
    if (active.key === "adjustments" && Number(form.quantity) < 0
      && !window.confirm("This adjustment will reduce warehouse stock. Continue?")) return;
    setSaving(true);
    setNotice(null);
    try {
      const payload = { ...form };
      if (payload.items) payload.items = payload.items.filter((line) => line.itemId && line.quantity);
      if (payload.purchaseOrderId === "") payload.purchaseOrderId = null;
      const config = active.key === "adjustments"
        ? { headers: { "Idempotency-Key": adjustmentKey } }
        : undefined;
      await api.post(active.endpoint, payload, config);
      setNotice({ type: "success", message: `${active.label} record created.` });
      setForm(emptyForm(active));
      if (active.key === "adjustments") setAdjustmentKey(window.crypto.randomUUID());
      await load(1, active);
    } catch (error) {
      setNotice({ type: "error", message: getApiError(error) });
    } finally {
      setSaving(false);
    }
  }

  async function postDocument(row) {
    if (!active || !canPost || row.status !== "draft") return;
    if (!window.confirm(`Post this ${active.label.toLowerCase()} document? Stock quantities will change.`)) return;
    setSaving(true);
    setNotice(null);
    try {
      await api.post(`${active.endpoint}/${row.id}/post`);
      setNotice({ type: "success", message: `${active.label} document posted.` });
      await load(pagination.page, active);
    } catch (error) {
      setNotice({ type: "error", message: getApiError(error) });
    } finally {
      setSaving(false);
    }
  }

  async function exportCsv() {
    if (!active) return;
    setNotice(null);
    try {
      const allRows = [];
      const exportPages = Math.ceil(pagination.total / 100);
      if (pagination.total > 10000) throw new Error("Export is limited to 10,000 rows. Refine the filters and try again.");
      for (let page = 1; page <= exportPages; page += 1) {
        const { data } = await api.get(active.endpoint, {
          params: {
            page,
            limit: 100,
            search: search || undefined,
            status: active.status && status ? status : undefined,
            warehouseId: active.warehouseFilter && warehouseId ? warehouseId : undefined
          }
        });
        allRows.push(...(data.items || []));
        if (allRows.length > 10000) throw new Error("Export is limited to 10,000 rows. Refine the filters and try again.");
      }
      const columns = [...new Set(allRows.flatMap((row) => Object.keys(row)))];
      const csv = [columns.map(csvCell).join(","), ...allRows.map((row) => columns.map((column) => csvCell(row[column])).join(","))].join("\r\n");
      const url = window.URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `inventory-${active.key}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setNotice({ type: "error", message: error instanceof Error ? error.message : getApiError(error) });
    }
  }

  function renderField(field) {
    if (field === "items") {
      return (
        <div className="space-y-3 sm:col-span-2 lg:col-span-3" key={field}>
          <span className="field-label">Stock items</span>
          {form.items?.map((line, index) => (
            <div className="grid gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]" key={`${index}`}>
              <select className="form-input" required value={line.itemId} onChange={(event) => updateLine(index, "itemId", event.target.value)}>
                <option value="">Select item</option>
                {catalog.items.map((item) => <option key={item.id} value={item.id}>{item.sku} — {item.name}</option>)}
              </select>
              <input className="form-input" type="number" min="0.000001" step="0.000001" required value={line.quantity} placeholder="Quantity" onChange={(event) => updateLine(index, "quantity", event.target.value)} />
              <button className="secondary-button" type="button" disabled={form.items.length === 1} onClick={() => setForm((current) => ({ ...current, items: current.items.filter((_, lineIndex) => lineIndex !== index) }))}>Remove</button>
            </div>
          ))}
          <button className="secondary-button" type="button" onClick={() => setForm((current) => ({ ...current, items: [...current.items, { itemId: "", quantity: "" }] }))}>Add item</button>
        </div>
      );
    }

    if (["warehouseId", "fromWarehouseId", "toWarehouseId"].includes(field)) {
      return (
        <label className="field-label" key={field}>{field === "warehouseId" ? "Warehouse" : field === "fromWarehouseId" ? "Source warehouse" : "Destination warehouse"}
          <select className="form-input" required value={form[field]} onChange={(event) => updateField(field, event.target.value)}>
            <option value="">Select warehouse</option>
            {catalog.warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.code} — {warehouse.name}</option>)}
          </select>
        </label>
      );
    }

    if (field === "itemId") {
      return (
        <label className="field-label" key={field}>Item
          <select className="form-input" required value={form[field]} onChange={(event) => updateField(field, event.target.value)}>
            <option value="">Select item</option>
            {catalog.items.map((item) => <option key={item.id} value={item.id}>{item.sku} — {item.name}</option>)}
          </select>
        </label>
      );
    }

    if (field === "supplierId") {
      return (
        <label className="field-label" key={field}>Supplier
          <select className="form-input" required value={form[field]} onChange={(event) => updateField(field, event.target.value)}>
            <option value="">Select supplier</option>
            {catalog.suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
          </select>
        </label>
      );
    }

    if (field === "purchaseOrderId") {
      return (
        <label className="field-label" key={field}>Purchase order (optional)
          <select className="form-input" value={form[field]} onChange={(event) => updateField(field, event.target.value)}>
            <option value="">No linked purchase order</option>
            {catalog.purchaseOrders.map((order) => <option key={order.id} value={order.id}>{order.orderNumber} — {order.status}</option>)}
          </select>
        </label>
      );
    }

    if (field === "returnType") {
      const canCreateCustomerReturn = permissions.has("stock_returns:create") || permissions.has("customer_returns:create");
      const canCreateSupplierReturn = permissions.has("stock_returns:create") || permissions.has("supplier_returns:create");
      return (
        <label className="field-label" key={field}>Return type
          <select className="form-input" required value={form[field]} onChange={(event) => updateField(field, event.target.value)}>
            <option value="">Select return type</option>
            {canCreateCustomerReturn && <option value="customer">Customer return (stock in)</option>}
            {canCreateSupplierReturn && <option value="supplier">Supplier return (stock out)</option>}
          </select>
        </label>
      );
    }

    const textArea = field === "reason";
    const isQuantity = field === "quantity";
    return (
      <label className="field-label" key={field}>{field.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase())}
        {textArea
          ? <textarea className="form-input min-h-20" required maxLength={500} value={form[field]} onChange={(event) => updateField(field, event.target.value)} />
          : <input className="form-input" required maxLength={40} type={isQuantity ? "number" : "text"} min={isQuantity ? undefined : undefined} step={isQuantity ? "0.000001" : undefined} value={form[field]} onChange={(event) => updateField(field, event.target.value)} />}
      </label>
    );
  }

  if (!availableWorkflows.length) {
    return <Alert variant="error">No inventory workflow read permission is assigned to this account.</Alert>;
  }

  const columns = rows[0]
    ? Object.keys(rows[0]).filter((key) => key !== "id").slice(0, 7)
    : [];
  const valuation = active?.key === "valuation" && rows.length ? rows[0] : null;

  return (
    <div>
      <p className="sr-only">{title}: {description}</p>
      {notice && <div className="mt-5"><Alert variant={notice.type} title={notice.type === "success" ? "Success" : "Error"}>{notice.message}</Alert></div>}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Inventory workflows">
        {availableWorkflows.map((item) => (
          <button className={selectedKey === item.key ? "primary-button" : "secondary-button"} key={item.key} type="button" role="tab" aria-selected={selectedKey === item.key} onClick={() => setSelectedKey(item.key)}>{item.label}</button>
        ))}
      </div>
      {active?.form && canCreate && (
        <form className="surface-card mt-5 grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3" onSubmit={submit}>
          <h2 className="text-lg font-semibold text-slate-900 sm:col-span-2 lg:col-span-3">{active.immediate ? "Record stock adjustment" : `Create ${active.label.toLowerCase()} document`}</h2>
          {active.form.map(renderField)}
          <div className="flex items-end sm:col-span-2 lg:col-span-3">
            <button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : active.immediate ? "Record adjustment" : "Create draft"}</button>
          </div>
        </form>
      )}
      <div className="surface-card mt-5 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input className="form-input flex-1" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${active?.label.toLowerCase() || "inventory"}`} />
          {active?.status && <input className="form-input sm:w-40" value={status} onChange={(event) => setStatus(event.target.value)} placeholder="Status filter" />}
          {active?.warehouseFilter && <select className="form-input sm:w-56" value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)}><option value="">All warehouses</option>{catalog.warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.code} — {warehouse.name}</option>)}</select>}
          <button className="secondary-button" type="button" disabled={loading} onClick={() => load(1)}>Search</button>
          <button className="secondary-button" type="button" disabled={loading || rows.length === 0} onClick={exportCsv}>Export CSV</button>
          <button className="secondary-button" type="button" onClick={() => window.print()}>Print</button>
        </div>
        {valuation && <p className="mt-4 text-sm text-slate-700">Current stock value: <strong>{valuation.valuation?.totalValue ?? "0.00"}</strong> · Quantity: <strong>{valuation.valuation?.totalQuantity ?? "0"}</strong></p>}
      </div>
      <div className="surface-card mt-5 overflow-x-auto">
        {loading ? <p className="p-6 text-sm text-slate-500">Loading inventory records…</p> : rows.length === 0 ? <p className="p-6 text-sm text-slate-500">No inventory records found.</p> : (
          <table className="w-full text-left text-sm">
            <thead><tr>{columns.map((column) => <th className="border-b px-4 py-3 text-xs uppercase text-slate-500" key={column}>{column.replace(/([A-Z])/g, " $1")}</th>)}<th className="border-b px-4 py-3">Actions</th></tr></thead>
            <tbody>{rows.map((row) => (
              <tr className="border-b last:border-0" key={row.id}>
                {columns.map((column) => <td className="max-w-xs px-4 py-3 text-slate-700" key={column}><span className="line-clamp-2">{displayValue(row[column])}</span></td>)}
                <td className="px-4 py-3">{canPost && row.status === "draft" && <button className="text-brand-700 disabled:opacity-50" type="button" disabled={saving} onClick={() => postDocument(row)}>{active.postLabel}</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
        <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
          <span>{pagination.total} records</span>
          <div className="flex gap-2">
            <button className="secondary-button" type="button" disabled={loading || pagination.page <= 1} onClick={() => load(pagination.page - 1)}>Previous</button>
            <button className="secondary-button" type="button" disabled={loading || pagination.page >= pagination.pages} onClick={() => load(pagination.page + 1)}>Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
