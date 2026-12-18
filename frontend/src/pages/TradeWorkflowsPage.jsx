import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { api, getApiError } from "../services/api.ts";

const CONFIG = {
  "purchase-orders": {
    endpoint: "/trade/purchase-orders",
    resource: "purchases",
    partyKey: "supplierId",
    partyLabel: "Supplier",
    partyList: "suppliers",
    partyField: "supplier",
    createLabel: "New purchase order",
    emptyText: "No purchase orders yet."
  },
  "sales-orders": {
    endpoint: "/trade/sales-orders",
    resource: "sales",
    partyKey: "customerId",
    partyLabel: "Customer",
    partyList: "customers",
    partyField: "customer",
    createLabel: "New sales order",
    emptyText: "No sales orders yet."
  }
};

const STATUS_STYLE = {
  draft: "bg-slate-100 text-slate-700",
  approved: "bg-blue-100 text-blue-800",
  received: "bg-amber-100 text-amber-800",
  delivered: "bg-amber-100 text-amber-800",
  invoiced: "bg-indigo-100 text-indigo-800",
  paid: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800"
};

const blankLine = () => ({ itemId: "", description: "", quantity: "1", unitPrice: "" });

export default function TradeWorkflowsPage({ title, description, workflow }) {
  const config = CONFIG[workflow] || CONFIG["purchase-orders"];
  const isPurchase = workflow !== "sales-orders";
  const { user } = useAuth();
  const permissions = useMemo(() => new Set(Array.isArray(user?.permissions) ? user.permissions : []), [user?.permissions]);
  const can = (permission) => permissions.has(permission);

  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [lookups, setLookups] = useState({ suppliers: [], customers: [], items: [], warehouses: [] });
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [partyId, setPartyId] = useState("");
  const [lines, setLines] = useState([blankLine()]);
  const [warehouseId, setWarehouseId] = useState("");
  const [payment, setPayment] = useState(null); // { orderId, invoiceId, amount, method }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get(config.endpoint, { params: { page, limit: 20, status: status || undefined } });
      setOrders(response.data.items);
      setPagination(response.data.pagination);
    } catch (error) {
      setNotice({ type: "error", text: getApiError(error) });
    } finally {
      setLoading(false);
    }
  }, [config.endpoint, page, status]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    api.get("/trade/lookups").then((response) => setLookups(response.data)).catch(() => {});
  }, []);
  useEffect(() => { setPage(1); setShowForm(false); setPayment(null); }, [workflow]);

  const updateLine = (index, patch) => setLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  const pickItem = (index, itemId) => {
    const item = lookups.items.find((entry) => entry.id === itemId);
    updateLine(index, { itemId, description: item ? item.name : lines[index].description });
  };

  const formTotal = lines.reduce((sum, line) => {
    const amount = Number(line.quantity) * Number(line.unitPrice);
    return sum + (Number.isFinite(amount) ? amount : 0);
  }, 0);

  async function createOrder(event) {
    event.preventDefault();
    setBusyId("new");
    setNotice(null);
    try {
      await api.post(config.endpoint, {
        [config.partyKey]: partyId,
        items: lines.map((line) => ({
          itemId: line.itemId || undefined,
          description: line.description,
          quantity: String(line.quantity),
          unitPrice: String(line.unitPrice)
        }))
      });
      setNotice({ type: "success", text: "Order created as a draft." });
      setShowForm(false);
      setPartyId("");
      setLines([blankLine()]);
      await load();
    } catch (error) {
      setNotice({ type: "error", text: getApiError(error) });
    } finally {
      setBusyId("");
    }
  }

  async function run(order, action, body = {}, successText) {
    setBusyId(order.id);
    setNotice(null);
    try {
      const response = await api.post(`${config.endpoint}/${order.id}/${action}`, body);
      const journalNote = response.data.journalPosted === false
        ? " Accounting entry was not posted automatically (check the chart of accounts or period)."
        : response.data.journalPosted ? " Accounting entry posted." : "";
      setNotice({ type: "success", text: `${successText}${journalNote}` });
      await load();
    } catch (error) {
      setNotice({ type: "error", text: getApiError(error) });
    } finally {
      setBusyId("");
    }
  }

  async function submitPayment(event) {
    event.preventDefault();
    setBusyId(payment.orderId);
    setNotice(null);
    try {
      const response = await api.post(`/trade/invoices/${payment.invoiceId}/payments`, { amount: payment.amount, method: payment.method });
      setNotice({
        type: "success",
        text: `Payment recorded. Invoice is now ${response.data.invoiceStatus}.${response.data.journalPosted ? " Accounting entry posted." : ""}`
      });
      setPayment(null);
      await load();
    } catch (error) {
      setNotice({ type: "error", text: getApiError(error) });
    } finally {
      setBusyId("");
    }
  }

  function actions(order) {
    const buttons = [];
    const busy = busyId === order.id;
    const add = (label, onClick, tone = "primary") => buttons.push(
      <button key={label} type="button" disabled={busy} onClick={onClick}
        className={`rounded px-3 py-1 text-sm font-medium disabled:opacity-50 ${tone === "danger" ? "border border-red-300 text-red-700" : "bg-blue-600 text-white"}`}>
        {label}
      </button>
    );
    if (isPurchase) {
      if (order.status === "draft" && can("purchases:update")) add("Approve", () => run(order, "approve", {}, "Purchase order approved."));
      if (["draft", "approved"].includes(order.status) && can("purchases:update")) add("Cancel", () => run(order, "cancel", {}, "Purchase order cancelled."), "danger");
      if (order.status === "approved" && can("purchases:update") && can("goods_receiving:create")) {
        add("Receive goods", () => {
          if (!warehouseId) return setNotice({ type: "error", text: "Choose a receiving warehouse first." });
          return run(order, "receive", { warehouseId }, "Draft goods receipt created. Post it on the Goods Receiving page to update stock.");
        });
      }
      if (order.status === "received" && can("purchases:update") && can("supplier_invoices:create")) add("Record supplier invoice", () => run(order, "invoice", {}, "Supplier invoice recorded."));
    } else {
      if (order.status === "draft" && can("sales:update")) add("Approve", () => run(order, "approve", {}, "Sales order approved."));
      if (order.status === "approved" && can("sales:update")) add("Mark delivered", () => run(order, "deliver", {}, "Delivery recorded."));
      if (order.status === "delivered" && can("sales:update") && can("invoices:create")) add("Create invoice", () => run(order, "invoice", {}, "Invoice created."));
      const invoice = order.invoices?.[0];
      if (invoice && invoice.status !== "paid" && can("payments:create")) {
        add("Record payment", () => setPayment({ orderId: order.id, invoiceId: invoice.id, amount: "", method: "cash" }));
      }
    }
    return buttons;
  }

  const canCreate = can(`${config.resource}:create`);
  const parties = lookups[config.partyList] || [];

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{title}</h1>
          {description && <p className="text-sm text-slate-600">{description}</p>}
        </div>
        {canCreate && (
          <button type="button" onClick={() => setShowForm((value) => !value)} className="rounded bg-blue-600 px-4 py-2 text-white">
            {showForm ? "Close form" : config.createLabel}
          </button>
        )}
      </header>

      {notice && (
        <div role="status" className={`rounded border p-3 text-sm ${notice.type === "error" ? "border-red-300 bg-red-50 text-red-800" : "border-green-300 bg-green-50 text-green-800"}`}>
          {notice.text}
        </div>
      )}

      {showForm && (
        <form onSubmit={createOrder} className="space-y-3 rounded border bg-white p-4">
          <label className="block text-sm font-medium">{config.partyLabel}
            <select required value={partyId} onChange={(event) => setPartyId(event.target.value)} className="mt-1 block w-full rounded border p-2">
              <option value="">Select…</option>
              {parties.map((party) => <option key={party.id} value={party.id}>{party.name}</option>)}
            </select>
          </label>
          <div className="space-y-2">
            {lines.map((line, index) => (
              <div key={index} className="grid gap-2 md:grid-cols-[2fr_2fr_1fr_1fr_auto]">
                <select value={line.itemId} onChange={(event) => pickItem(index, event.target.value)} className="rounded border p-2" aria-label="Stock item">
                  <option value="">Non-stock line</option>
                  {lookups.items.map((item) => <option key={item.id} value={item.id}>{item.sku} — {item.name}</option>)}
                </select>
                <input required value={line.description} onChange={(event) => updateLine(index, { description: event.target.value })} placeholder="Description" className="rounded border p-2" />
                <input required inputMode="decimal" value={line.quantity} onChange={(event) => updateLine(index, { quantity: event.target.value })} placeholder="Qty" className="rounded border p-2" />
                <input required inputMode="decimal" value={line.unitPrice} onChange={(event) => updateLine(index, { unitPrice: event.target.value })} placeholder="Unit price" className="rounded border p-2" />
                <button type="button" disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((_, i) => i !== index))} className="rounded border px-3 disabled:opacity-40">Remove</button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={() => setLines((current) => [...current, blankLine()])} className="rounded border px-3 py-1 text-sm">Add line</button>
            <span className="text-sm">Estimated total: <strong>{formTotal.toFixed(2)}</strong></span>
            <button type="submit" disabled={busyId === "new"} className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50">Save draft</button>
          </div>
        </form>
      )}

      {payment && (
        <form onSubmit={submitPayment} className="flex flex-wrap items-end gap-3 rounded border bg-white p-4">
          <label className="text-sm font-medium">Amount
            <input required inputMode="decimal" value={payment.amount} onChange={(event) => setPayment({ ...payment, amount: event.target.value })} className="mt-1 block rounded border p-2" />
          </label>
          <label className="text-sm font-medium">Method
            <select value={payment.method} onChange={(event) => setPayment({ ...payment, method: event.target.value })} className="mt-1 block rounded border p-2">
              {["cash", "bank_transfer", "mobile_money", "cheque", "card"].map((method) => <option key={method} value={method}>{method.replace("_", " ")}</option>)}
            </select>
          </label>
          <button type="submit" className="rounded bg-blue-600 px-4 py-2 text-white">Save payment</button>
          <button type="button" onClick={() => setPayment(null)} className="rounded border px-4 py-2">Cancel</button>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm">Status
          <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="ml-2 rounded border p-1">
            <option value="">All</option>
            {Object.keys(STATUS_STYLE).map((key) => <option key={key} value={key}>{key}</option>)}
          </select>
        </label>
        {isPurchase && can("goods_receiving:create") && (
          <label className="text-sm">Receiving warehouse
            <select value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)} className="ml-2 rounded border p-1">
              <option value="">Select…</option>
              {lookups.warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>)}
            </select>
          </label>
        )}
      </div>

      <div className="overflow-x-auto rounded border bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="p-3">Number</th>
              <th className="p-3">{config.partyLabel}</th>
              <th className="p-3">Lines</th>
              <th className="p-3 text-right">Total</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td className="p-3" colSpan={6}>Loading…</td></tr>}
            {!loading && orders.length === 0 && <tr><td className="p-3" colSpan={6}>{config.emptyText}</td></tr>}
            {orders.map((order) => (
              <tr key={order.id} className="border-t align-top">
                <td className="p-3 font-medium">{order.orderNumber}</td>
                <td className="p-3">{order[config.partyField]?.name || "—"}</td>
                <td className="p-3">{order.items.map((item) => `${item.description} × ${Number(item.quantity)}`).join(", ")}</td>
                <td className="p-3 text-right">{order.total}</td>
                <td className="p-3"><span className={`rounded px-2 py-0.5 text-xs ${STATUS_STYLE[order.status] || "bg-slate-100"}`}>{order.status}</span></td>
                <td className="p-3"><div className="flex flex-wrap gap-2">{actions(order)}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <footer className="flex items-center justify-between text-sm">
        <span>{pagination.total} orders</span>
        <div className="flex items-center gap-2">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button>
          <span>Page {pagination.page} of {pagination.pages || 1}</span>
          <button type="button" disabled={page >= pagination.pages} onClick={() => setPage(page + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button>
        </div>
      </footer>
    </section>
  );
}
