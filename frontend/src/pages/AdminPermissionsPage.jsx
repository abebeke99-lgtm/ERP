import { useEffect, useState } from "react";
import Alert from "../components/common/Alert.jsx";
import Button from "../components/common/Button.jsx";
import ConfirmationDialog from "../components/common/ConfirmationDialog.jsx";
import InputField from "../components/common/InputField.jsx";
import Modal from "../components/common/Modal.jsx";
import PageHeader from "../components/common/PageHeader.jsx";
import SelectField from "../components/common/SelectField.jsx";
import DataTable from "../components/DataTable.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import FeedbackMessage from "../components/FeedbackMessage.jsx";
import Loader from "../components/Loader.jsx";
import { getApiError } from "../services/api.js";
import { createAdminPermission, deleteAdminPermission, listAdminPermissions, updateAdminPermission } from "../services/adminService.js";

const ACTIONS = ["read", "create", "update", "delete", "approve", "export", "manage"];

export default function AdminPermissionsPage({ page }) {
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
    listAdminPermissions()
      .then((result) => { if (active) setPermissions(result); })
      .catch((requestError) => { if (active) setError(getApiError(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refreshVersion]);

  function openCreate() {
    setForm({ mode: "create", values: { resource: "", action: "read", description: "" } });
  }

  function openEdit(permission) {
    setForm({ mode: "edit", permission, values: { description: permission.description || "" } });
  }

  function changeField(field, value) {
    setForm((current) => ({ ...current, values: { ...current.values, [field]: value } }));
  }

  async function savePermission(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (form.mode === "create") await createAdminPermission(form.values);
      else await updateAdminPermission(form.permission._id, form.values);
      setForm(null);
      setNotice(form.mode === "create" ? "Permission created." : "Permission description updated.");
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
      await deleteAdminPermission(deleteTarget._id);
      setDeleteTarget(null);
      setNotice(`${deleteTarget.resource}:${deleteTarget.action} deleted.`);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  }

  const rows = permissions.map((permission) => ({
    id: permission._id,
    resource: <span className="font-semibold text-slate-800">{permission.resource}</span>,
    action: permission.action,
    description: permission.description || "—",
    actions: (
      <div className="flex gap-1">
        <button className="rounded-md px-2 py-1 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => openEdit(permission)} type="button">Edit description</button>
        <button className="rounded-md px-2 py-1 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500" onClick={() => setDeleteTarget(permission)} type="button">Delete</button>
      </div>
    )
  }));
  const columns = [
    { key: "resource", label: "Resource" },
    { key: "action", label: "Action" },
    { key: "description", label: "Description" },
    { key: "actions", label: "Actions" }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        actions={<Button onClick={openCreate}>Add permission</Button>}
        description="Define permission capabilities. A permission grants nothing until assigned to a role and enforced by a backend route."
        eyebrow="Administrator · access control"
        title={page.label}
      />
      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <FeedbackMessage>{error}</FeedbackMessage>}
      <section aria-busy={loading} className="surface-card p-4 sm:p-5" aria-label="Permission catalog">
        {loading ? <Loader label="Loading permissions…" /> : permissions.length ? (
          <DataTable columns={columns} rows={rows} pageSize={100} />
        ) : <EmptyState title="No permissions defined" description="Add permission definitions, then assign them to roles." icon="roles" />}
      </section>

      <Modal open={Boolean(form)} onClose={() => !saving && setForm(null)} title={form?.mode === "create" ? "Add permission" : "Edit permission description"} description="Resource and action identify a unique permission capability.">
        {form && (
          <form className="space-y-4" onSubmit={savePermission}>
            {form.mode === "create" ? (
              <>
                <InputField id="permission-resource" label="Resource" hint="Example: finance, inventory, or tasks." maxLength={80} required value={form.values.resource} onChange={(event) => changeField("resource", event.target.value)} />
                <SelectField id="permission-action" label="Action" required value={form.values.action} onChange={(event) => changeField("action", event.target.value)}>
                  {ACTIONS.map((action) => <option key={action} value={action}>{action}</option>)}
                </SelectField>
              </>
            ) : <p className="rounded-lg bg-slate-50 p-3 text-sm font-semibold text-slate-700">{form.permission.resource}:{form.permission.action}</p>}
            <InputField id="permission-description" label="Description" maxLength={300} value={form.values.description} onChange={(event) => changeField("description", event.target.value)} />
            <div className="flex justify-end gap-2">
              <Button disabled={saving} onClick={() => setForm(null)} type="button" variant="secondary">Cancel</Button>
              <Button disabled={saving} type="submit">{saving ? "Saving…" : "Save permission"}</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => !saving && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete permission?"
        description={deleteTarget ? `${deleteTarget.resource}:${deleteTarget.action} cannot be deleted while assigned to a role.` : ""}
        confirmLabel="Delete permission"
        loading={saving}
      />
    </div>
  );
}
