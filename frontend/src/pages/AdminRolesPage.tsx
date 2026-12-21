import { useEffect, useState } from "react";
import Alert from "../components/common/Alert";
import Button from "../components/common/Button";
import ConfirmationDialog from "../components/common/ConfirmationDialog";
import InputField from "../components/common/InputField";
import SelectField from "../components/common/SelectField";
import Modal from "../components/common/Modal";
import PageHeader from "../components/common/PageHeader";
import StatusBadge from "../components/common/StatusBadge";
import DataTable from "../components/DataTable";
import EmptyState from "../components/common/EmptyState";
import FeedbackMessage from "../components/FeedbackMessage";
import Loader from "../components/Loader";
import { getApiError } from "../services/api.ts";
import { createAdminRole, deleteAdminRole, listAdminPermissions, listAdminRoles, listAdminRoleHistory, updateAdminRole } from "../services/adminService.ts";

const MATRIX_ACTIONS = ["read", "create", "update", "delete", "approve", "export", "manage"];

function initialValues() {
  return { name: "", slug: "", description: "", isActive: true, permissions: [] };
}

function permissionIds(role) {
  return role.permissions.map((permission) => permission._id || permission);
}

export default function AdminRolesPage({ page }) {
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmSave, setConfirmSave] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [history, setHistory] = useState([]);
  const [matrixSearch, setMatrixSearch] = useState("");
  const [historyTarget, setHistoryTarget] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([listAdminRoles(), listAdminPermissions()])
      .then(([nextRoles, nextPermissions]) => {
        if (!active) return;
        setRoles(nextRoles);
        setPermissions(nextPermissions);
      })
      .catch((requestError) => { if (active) setError(getApiError(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refreshVersion]);

  useEffect(() => {
    if (page.label === "Create Role") setForm({ mode: "create", values: initialValues() });
    else setForm(null);
  }, [page.label]);

  function openCreate() {
    setForm({ mode: "create", values: initialValues() });
  }

  function openEdit(role) {
    setForm({
      mode: "edit",
      role,
      values: {
        name: role.name,
        slug: role.slug,
        description: role.description || "",
        isActive: role.isActive ?? true,
        permissions: permissionIds(role)
      }
    });
  }

  function changeField(field, value) {
    setForm((current) => ({ ...current, values: { ...current.values, [field]: value } }));
  }

  function togglePermission(id) {
    setForm((current) => {
      const selected = current.values.permissions.includes(id);
      return {
        ...current,
        values: {
          ...current.values,
          permissions: selected
            ? current.values.permissions.filter((permissionId) => permissionId !== id)
            : [...current.values.permissions, id]
        }
      };
    });
  }

  async function saveRole(event) {
    event.preventDefault();
    const { slug, ...editable } = form.values;
    const permissionChanged = form.mode === "edit" && JSON.stringify([...(form.role.permissions||[])].map((p:any)=>p._id||p.id).sort()) !== JSON.stringify([...(form.values.permissions||[])].sort());
    if (permissionChanged && !confirmSave) { setConfirmSave(true); return; }
    setSaving(true);
    setError("");
    try {
      if (form.mode === "create") await createAdminRole(form.values);
      else await updateAdminRole(form.role.id, editable);
      setForm(null);
      setConfirmSave(false);
      setNotice(form.mode === "create" ? "Role created. Users assigned this role receive a basic dashboard and task workspace." : "Role updated.");
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function toggleRoleStatus(role) {
    setSaving(true);
    setError("");
    try {
      await updateAdminRole(role.id, { isActive: !(role.isActive ?? true) });
      setNotice(`Role ${role.name} ${role.isActive ? "deactivated" : "activated"}.`);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function openHistory(role) {
    setHistoryTarget(role);
    try {
      setHistory(await listAdminRoleHistory(role.id));
    } catch (requestError) {
      setHistory([]);
      setError(getApiError(requestError));
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    setError("");
    try {
      await deleteAdminRole(deleteTarget.id);
      setDeleteTarget(null);
      setNotice(`Role ${deleteTarget.name} deleted.`);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  }

  const filteredRoles = roles.filter((role) => {
    const matchesSearch = `${role.name} ${role.slug} ${role.description || ""}`.toLowerCase().includes(search.toLowerCase().trim());
    const matchesStatus = statusFilter === "all"
      || (statusFilter === "active" && (role.isActive ?? true))
      || (statusFilter === "inactive" && !(role.isActive ?? true));
    return matchesSearch && matchesStatus;
  });

  const rows = filteredRoles.map((role) => ({
    id: role.id,
    role: <div><p className="font-semibold text-slate-800">{role.name}</p><p className="text-xs text-slate-500">{role.slug}</p></div>,
    description: role.description || "—",
    users: role.userCount,
    permissions: role.permissions.length,
    type: <StatusBadge tone={role.isSystem ? "info" : "neutral"}>{role.isSystem ? "System" : "Custom"}</StatusBadge>,
    status: <StatusBadge tone={(role.isActive ?? true) ? "success" : "error"}>{(role.isActive ?? true) ? "Active" : "Inactive"}</StatusBadge>,
    actions: (
      <div className="flex gap-1">
        <button className="rounded-md px-2 py-1 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => openEdit(role)} type="button">Edit</button>
        <button className="rounded-md px-2 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => openHistory(role)} type="button">History</button>
        {!(role.isSystem && role.slug === "administrator") && <button className="rounded-md px-2 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => toggleRoleStatus(role)} type="button">{(role.isActive ?? true) ? "Deactivate" : "Activate"}</button>}
        {!role.isSystem && <button className="rounded-md px-2 py-1 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500" onClick={() => setDeleteTarget(role)} type="button">Delete</button>}
      </div>
    )
  }));
  const columns = [
    { key: "role", label: "Role" },
    { key: "description", label: "Description" },
    { key: "users", label: "Users" },
    { key: "permissions", label: "Permissions" },
    { key: "type", label: "Type" },
    { key: "status", label: "Status" },
    { key: "actions", label: "Actions" }
  ];

  const matrixModules = [...new Set(permissions.map((permission) => permission.resource))]
    .filter((resource) => resource.toLowerCase().includes(matrixSearch.toLowerCase().trim()))
    .sort();

  return (
    <div className="space-y-6">
      <PageHeader
        actions={<Button onClick={openCreate}>Create role</Button>}
        description="Manage the seeded system roles and create custom roles with explicitly assigned permissions."
        eyebrow="Administrator · access control"
        title={page.label}
      />
      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <FeedbackMessage>{error}</FeedbackMessage>}
      <section className="surface-card p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
          <InputField id="role-search" label="Search roles" maxLength={100} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, slug, or description" type="search" />
          <SelectField id="role-status-filter" label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">All roles</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </SelectField>
        </div>
      </section>
      <section aria-busy={loading} className="surface-card p-4 sm:p-5" aria-label="Roles">
        {loading ? <Loader label="Loading roles…" /> : filteredRoles.length ? (
          <DataTable columns={columns} rows={rows} pageSize={100} />
        ) : <EmptyState title="No roles found" description="Seed the system roles or create a custom role." icon="roles" />}
      </section>

      <Modal open={Boolean(form)} onClose={() => { if (!saving) { setForm(null); setConfirmSave(false); } }} title={form?.mode === "create" ? "Create role" : "Edit role"} description="System role slugs are fixed because they are used by application access policies." className="max-w-3xl">
        {form && (
          <form className="space-y-4" onSubmit={saveRole}>
            <div className="grid gap-4 sm:grid-cols-2">
              <InputField id="role-name" label="Role name" maxLength={80} required value={form.values.name} onChange={(event) => changeField("name", event.target.value)} />
              {form.mode === "create" ? (
                <InputField id="role-slug" label="Role slug" hint="Use lowercase letters, numbers, and underscores." maxLength={40} required value={form.values.slug} onChange={(event) => changeField("slug", event.target.value)} />
              ) : (
                <InputField id="role-slug-readonly" label="Role slug" readOnly value={form.values.slug} />
              )}
              <InputField className="sm:col-span-2" id="role-description" label="Description" maxLength={300} value={form.values.description} onChange={(event) => changeField("description", event.target.value)} />
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
                <input checked={form.values.isActive} type="checkbox" onChange={(event) => changeField("isActive", event.target.checked)} />
                Role is active
              </label>
            </div>
            <fieldset className="rounded-xl border border-slate-200 p-4">
              <legend className="px-1 text-sm font-semibold text-slate-800">Permissions ({form.values.permissions.length})</legend>
              <div className="mb-3 grid gap-3 sm:grid-cols-2">
                <InputField id="permission-matrix-search" label="Search permissions" value={matrixSearch} onChange={(event) => setMatrixSearch(event.target.value)} placeholder="Module or resource" />
                <div className="flex items-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => changeField("permissions", permissions.map((permission) => permission._id))}>Select all</Button>
                  <Button type="button" variant="ghost" onClick={() => changeField("permissions", [])}>Clear all</Button>
                </div>
              </div>
              {permissions.length ? (
                <div className="max-h-72 overflow-auto rounded-lg border border-slate-200">
                  <table className="min-w-full text-left text-sm">
                    <thead className="sticky top-0 bg-slate-50">
                      <tr><th className="table-th">Module</th>{MATRIX_ACTIONS.map((action) => <th key={action} className="table-th text-center">{action === "update" ? "Edit" : action === "read" ? "View" : action[0].toUpperCase() + action.slice(1)}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {matrixModules.map((resource) => (
                        <tr key={resource}>
                          <th className="table-td font-semibold text-slate-800">{resource.replace(/_/g, " ")}</th>
                          {MATRIX_ACTIONS.map((action) => {
                            const permission = permissions.find((item) => item.resource === resource && item.action === action);
                            return <td key={action} className="table-td text-center">{permission ? <input aria-label={`${resource} ${action}`} checked={form.values.permissions.includes(permission._id)} className="h-4 w-4 accent-brand-600" type="checkbox" onChange={() => togglePermission(permission._id)} /> : <span className="text-slate-300">—</span>}</td>;
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="text-sm text-slate-500">Create permission definitions in Permission Catalog first.</p>}
            </fieldset>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button disabled={saving} onClick={() => setForm(null)} type="button" variant="secondary">Cancel</Button>
              <Button disabled={saving} type="submit">{saving ? "Saving…" : form.mode === "create" ? "Create role" : "Save role"}</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={Boolean(historyTarget)} onClose={() => setHistoryTarget(null)} title={historyTarget ? `${historyTarget.name} history` : "Role history"} description="Recent role and permission changes from the audit log." footer={<Button type="button" variant="secondary" onClick={() => setHistoryTarget(null)}>Close</Button>}>
        {history.length ? (
          <div className="space-y-3">
            {history.map((entry) => (
              <div key={String(entry.id)} className="rounded-lg border border-slate-200 p-3">
                <p className="text-sm font-semibold text-slate-800">{String(entry.action)}</p>
                <p className="mt-1 text-xs text-slate-500">{entry.occurredAt ? new Date(String(entry.occurredAt)).toLocaleString() : "Unknown time"}</p>
              </div>
            ))}
          </div>
        ) : <EmptyState title="No role history" description="No role or permission changes have been recorded." icon="history" />}
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => !saving && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete custom role?"
        description={deleteTarget ? `Delete ${deleteTarget.name}? Roles assigned to users cannot be deleted.` : ""}
        confirmLabel="Delete role"
        loading={saving}
      />
    </div>
  );
}
