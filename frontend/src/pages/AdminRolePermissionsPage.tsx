import { useEffect, useMemo, useState } from "react";
import Alert from "../components/common/Alert";
import Button from "../components/common/Button";
import PageHeader from "../components/common/PageHeader";
import SelectField from "../components/common/SelectField";
import FeedbackMessage from "../components/FeedbackMessage";
import Loader from "../components/Loader";
import ConfirmationDialog from "../components/common/ConfirmationDialog";
import { getApiError } from "../services/api.ts";
import { listAdminPermissions, listAdminRoles, updateAdminRole } from "../services/adminService.ts";

const ACTIONS = ["read", "create", "update", "delete", "approve", "export", "manage"];

type Perm = { id?: string; _id?: string; resource: string; action: string }; type Role = { id: string; name: string; isSystem?: boolean; userCount?: number; permissions?: Perm[] }; function groupByResource(permissions: Perm[]) {
  const map = new Map<string, Perm[]>();
  for (const p of permissions) {
    const key = p.resource || "other";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(p);
  }
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

export default function AdminRolePermissionsPage({ page }: { page: { label: string } }) {
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Perm[]>([]);
  const [roleId, setRoleId] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmSave, setConfirmSave] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([listAdminRoles(), listAdminPermissions()])
      .then(([r, p]) => {
        if (!active) return;
        setRoles(r);
        setPermissions(p);
        const first = r[0];
        if (first) { setRoleId(first.id); setSelected((first.permissions || []).map((x) => x._id || x.id || "")); }
      })
      .catch((e) => { if (active) setError(getApiError(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const role = roles.find((r) => r.id === roleId) || null;
  useEffect(() => {
    if (!role) return;
    setSelected((role.permissions || []).map((p) => p._id || p.id || ""));
  }, [roleId]); // eslint-disable-line react-hooks/exhaustive-deps

  const grouped = useMemo(() => groupByResource(permissions), [permissions]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  function toggle(id: string) {
    setSelected((cur) => cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
  }
  function setGroup(ids: string[], on: boolean) {
    setSelected((cur) => {
      const set = new Set(cur);
      ids.forEach((id) => { if (on) set.add(id); else set.delete(id); });
      return [...set];
    });
  }

  async function save() {
    if (!role) return;
    setSaving(true); setError("");
    try {
      const updated = await updateAdminRole(role.id, { permissions: selected });
      setRoles((cur) => cur.map((r) => r.id === role.id ? { ...r, permissions: updated.permissions || r.permissions, userCount: r.userCount } : r));
      setNotice(`Permissions updated for ${role.name}.`);
      setConfirmSave(false);
    } catch (e) {
      setError(getApiError(e));
    } finally { setSaving(false); }
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Administrator / access control" title={page.label} description="Assign permissions to roles by module/action. Backend enforces permissions on protected APIs." />
      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <FeedbackMessage>{error}</FeedbackMessage>}
      <section className="surface-card p-4 sm:p-5 space-y-4">
        {loading ? <Loader label="Loading role permissions..." /> : (
          <>
            <div className="grid gap-4 md:grid-cols-3 md:items-end">
              <SelectField id="role-select" label="Role" value={roleId} onChange={(e) => { setRoleId(e.target.value); setNotice(""); }}>
                {roles.map((r) => <option key={r.id} value={r.id}>{r.name}{r.isSystem ? " (system)" : ""}</option>)}
              </SelectField>
              <div className="text-sm text-slate-600">
                <p><span className="font-semibold text-slate-800">Assigned permissions:</span> {selected.length}</p>
                <p><span className="font-semibold text-slate-800">Users on role:</span> {role?.userCount ?? 0}</p>
              </div>
              <div className="flex gap-2 md:justify-end">
                <Button type="button" variant="secondary" onClick={() => setSelected(permissions.map((p) => p._id || p.id))}>Select all</Button>
                <Button type="button" variant="secondary" onClick={() => setSelected([])}>Clear all</Button>
                <Button type="button" onClick={() => setConfirmSave(true)} disabled={!role || saving}>Save</Button>
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="table-th">Module / Resource</th>
                    {ACTIONS.map((a) => <th key={a} className="table-th capitalize">{a}</th>)}
                    <th className="table-th">Row</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {grouped.map(([resource, items]) => {
                    const byAction = new Map(items.map((p) => [p.action, p]));
                    const rowIds = items.map((p) => p._id || p.id || "").filter(Boolean);
                    const allOn = rowIds.length > 0 && rowIds.every((id) => selectedSet.has(id));
                    return (
                      <tr key={resource}>
                        <td className="table-td font-medium text-slate-800">{resource.replace(/_/g, " ")}</td>
                        {ACTIONS.map((action) => {
                          const perm = byAction.get(action);
                          if (!perm) return <td key={action} className="table-td text-slate-300">—</td>;
                          const id = perm._id || perm.id;
                          return (
                            <td key={action} className="table-td">
                              <label className="inline-flex items-center gap-2">
                                <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={selectedSet.has(id)} onChange={() => toggle(id)} />
                                <span className="sr-only">{resource} {action}</span>
                              </label>
                            </td>
                          );
                        })}
                        <td className="table-td">
                          <button type="button" className="text-xs font-semibold text-brand-700 hover:underline" onClick={() => setGroup(rowIds, !allOn)}>
                            {allOn ? "Clear" : "Select all"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500">Note: changing your own role's permissions is blocked by the server. Removing sensitive permissions may affect access immediately after refresh/token renewal.</p>
          </>
        )}
      </section>
      <ConfirmationDialog
        open={confirmSave}
        onClose={() => !saving && setConfirmSave(false)}
        onConfirm={save}
        title="Save role permissions?"
        description={role ? `This will replace permissions for ${role.name}. The change is audited by the backend.` : ""}
        confirmLabel="Save permissions"
        variant="primary"
        loading={saving}
      />
    </div>
  );
}
