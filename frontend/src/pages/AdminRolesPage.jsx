import { useEffect, useState } from "react";
import Alert from "../components/common/Alert.jsx";
import Button from "../components/common/Button.jsx";
import ConfirmationDialog from "../components/common/ConfirmationDialog.jsx";
import InputField from "../components/common/InputField.jsx";
import Modal from "../components/common/Modal.jsx";
import PageHeader from "../components/common/PageHeader.jsx";
import StatusBadge from "../components/common/StatusBadge.jsx";
import DataTable from "../components/DataTable.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import FeedbackMessage from "../components/FeedbackMessage.jsx";
import Loader from "../components/Loader.jsx";
import { getApiError } from "../services/api.ts";
import { createAdminRole, deleteAdminRole, listAdminPermissions, listAdminRoles, updateAdminRole } from "../services/adminService.ts";

function initialValues() {
  return { name: "", slug: "", description: "", permissions: [] };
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
  const [refreshVersion, setRefreshVersion] = useState(0);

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
    setSaving(true);
    setError("");
    try {
      const { slug, ...editable } = form.values;
      if (form.mode === "create") await createAdminRole(form.values);
      else await updateAdminRole(form.role.id, editable);
      setForm(null);
      setNotice(form.mode === "create" ? "Role created. Users assigned this role receive a basic dashboard and task workspace." : "Role updated.");
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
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

  const rows = roles.map((role) => ({
    id: role.id,
    role: <div><p className="font-semibold text-slate-800">{role.name}</p><p className="text-xs text-slate-500">{role.slug}</p></div>,
    description: role.description || "—",
    users: role.userCount,
    permissions: role.permissions.length,
    type: <StatusBadge tone={role.isSystem ? "info" : "neutral"}>{role.isSystem ? "System" : "Custom"}</StatusBadge>,
    actions: (
      <div className="flex gap-1">
        <button className="rounded-md px-2 py-1 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => openEdit(role)} type="button">Edit</button>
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
    { key: "actions", label: "Actions" }
  ];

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
      <section aria-busy={loading} className="surface-card p-4 sm:p-5" aria-label="Roles">
        {loading ? <Loader label="Loading roles…" /> : roles.length ? (
          <DataTable columns={columns} rows={rows} pageSize={100} />
        ) : <EmptyState title="No roles found" description="Seed the system roles or create a custom role." icon="roles" />}
      </section>

      <Modal open={Boolean(form)} onClose={() => !saving && setForm(null)} title={form?.mode === "create" ? "Create role" : "Edit role"} description="System role slugs are fixed because they are used by application access policies." className="max-w-3xl">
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
            </div>
            <fieldset className="rounded-xl border border-slate-200 p-4">
              <legend className="px-1 text-sm font-semibold text-slate-800">Permissions ({form.values.permissions.length})</legend>
              {permissions.length ? (
                <div className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
                  {permissions.map((permission) => (
                    <label key={permission._id} className="flex items-start gap-2 rounded-md p-2 text-sm hover:bg-slate-50 focus-within:ring-2 focus-within:ring-brand-500">
                      <input checked={form.values.permissions.includes(permission._id)} className="mt-1 h-4 w-4 accent-brand-600" onChange={() => togglePermission(permission._id)} type="checkbox" />
                      <span><span className="block font-medium text-slate-700">{permission.resource}:{permission.action}</span><span className="text-xs text-slate-500">{permission.description || "No description"}</span></span>
                    </label>
                  ))}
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
