import { useEffect, useState } from "react";
import Alert from "../components/common/Alert.jsx";
import Button from "../components/common/Button.jsx";
import ConfirmationDialog from "../components/common/ConfirmationDialog.jsx";
import InputField from "../components/common/InputField.jsx";
import Modal from "../components/common/Modal.jsx";
import PageHeader from "../components/common/PageHeader.jsx";
import Pagination from "../components/common/Pagination.jsx";
import SelectField from "../components/common/SelectField.jsx";
import StatusBadge from "../components/common/StatusBadge.jsx";
import DataTable from "../components/DataTable.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import FeedbackMessage from "../components/FeedbackMessage.jsx";
import Loader from "../components/Loader.jsx";
import { getApiError } from "../services/api.ts";
import { createAdminDepartment, deleteAdminDepartment, listAdminDepartments, listAdminUsers, updateAdminDepartment } from "../services/adminService.ts";

function managerName(user) {
  if (!user) return "Unassigned";
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || user.email;
}

function blankDepartment() {
  return { name: "", code: "", description: "", parentDepartment: "", manager: "", isActive: true };
}

export default function AdminDepartmentsPage({ page }) {
  const [departments, setDepartments] = useState([]);
  const [activeDepartments, setActiveDepartments] = useState([]);
  const [activeUsers, setActiveUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 0, total: 0 });
  const [currentPage, setCurrentPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      listAdminDepartments({ isActive: true, limit: 100 }),
      listAdminUsers({ status: "active", limit: 100 })
    ]).then(([departmentResult, userResult]) => {
      if (!active) return;
      setActiveDepartments(departmentResult.departments);
      setActiveUsers(userResult.users);
    }).catch((requestError) => { if (active) setError(getApiError(requestError)); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    listAdminDepartments({ page: currentPage, limit: 20, q: search || undefined })
      .then((result) => {
        if (!active) return;
        setDepartments(result.departments);
        setPagination(result.pagination);
      })
      .catch((requestError) => { if (active) setError(getApiError(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [currentPage, refreshVersion, search]);

  function openCreate() {
    setForm({ mode: "create", values: blankDepartment() });
  }

  function openEdit(department) {
    setForm({
      mode: "edit",
      department,
      values: {
        name: department.name,
        code: department.code,
        description: department.description || "",
        parentDepartment: department.parentDepartment?._id || "",
        manager: department.manager?._id || "",
        isActive: department.isActive
      }
    });
  }

  function changeField(field, value) {
    setForm((current) => ({ ...current, values: { ...current.values, [field]: value } }));
  }

  async function saveDepartment(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const values = {
        ...form.values,
        parentDepartment: form.values.parentDepartment || null,
        manager: form.values.manager || null
      };
      if (form.mode === "create") await createAdminDepartment(values);
      else await updateAdminDepartment(form.department._id, values);
      setForm(null);
      setNotice(form.mode === "create" ? "Department created." : "Department updated.");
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
      await deleteAdminDepartment(deleteTarget._id);
      setDeleteTarget(null);
      setNotice(`${deleteTarget.name} deleted.`);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  }

  function submitSearch(event) {
    event.preventDefault();
    setCurrentPage(1);
    setSearch(searchInput.trim());
  }

  const rows = departments.map((department) => ({
    id: department._id,
    name: <div><p className="font-semibold text-slate-800">{department.name}</p><p className="text-xs text-slate-500">{department.code}</p></div>,
    parent: department.parentDepartment?.name || "—",
    manager: managerName(department.manager),
    description: department.description || "—",
    status: <StatusBadge tone={department.isActive ? "success" : "neutral"}>{department.isActive ? "Active" : "Inactive"}</StatusBadge>,
    actions: (
      <div className="flex gap-1">
        <button className="rounded-md px-2 py-1 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => openEdit(department)} type="button">Edit</button>
        <button className="rounded-md px-2 py-1 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500" onClick={() => setDeleteTarget(department)} type="button">Delete</button>
      </div>
    )
  }));
  const columns = [
    { key: "name", label: "Department" },
    { key: "parent", label: "Parent" },
    { key: "manager", label: "Manager" },
    { key: "description", label: "Description" },
    { key: "status", label: "Status" },
    { key: "actions", label: "Actions" }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        actions={<Button onClick={openCreate}>Add department</Button>}
        description="Maintain the department hierarchy and manager assignments. Departments referenced by business records are protected from deletion."
        eyebrow="Administrator · organization"
        title={page.label}
      />
      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <FeedbackMessage>{error}</FeedbackMessage>}
      <section className="surface-card p-4 sm:p-5">
        <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={submitSearch}>
          <InputField className="w-full sm:max-w-md" id="department-search" label="Search departments" maxLength={100} onChange={(event) => setSearchInput(event.target.value)} placeholder="Name or code" type="search" value={searchInput} />
          <Button type="submit">Search</Button>
          <Button type="button" variant="secondary" onClick={() => { setSearchInput(""); setSearch(""); setCurrentPage(1); }}>Clear</Button>
        </form>
      </section>
      <section aria-busy={loading} className="surface-card p-4 sm:p-5" aria-label="Departments">
        <div className="mb-4 text-sm text-slate-500">{loading ? "Loading departments…" : `${pagination.total} department${pagination.total === 1 ? "" : "s"}`}</div>
        {loading ? <Loader label="Loading departments…" /> : departments.length ? <DataTable columns={columns} rows={rows} pageSize={100} /> : <EmptyState title="No departments found" description="Add a department or change the search." icon="departments" />}
        {!loading && pagination.pages > 1 && <Pagination currentPage={pagination.page} totalPages={pagination.pages} onPageChange={setCurrentPage} className="mt-4" />}
      </section>

      <Modal open={Boolean(form)} onClose={() => !saving && setForm(null)} title={form?.mode === "create" ? "Add department" : "Edit department"} description="Codes are unique. Parent departments cannot create hierarchy cycles." className="max-w-2xl">
        {form && (
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={saveDepartment}>
            <InputField id="department-name" label="Name" maxLength={120} required value={form.values.name} onChange={(event) => changeField("name", event.target.value)} />
            <InputField id="department-code" label="Code" maxLength={20} required value={form.values.code} onChange={(event) => changeField("code", event.target.value)} />
            <InputField className="sm:col-span-2" id="department-description" label="Description" maxLength={500} value={form.values.description} onChange={(event) => changeField("description", event.target.value)} />
            <SelectField id="department-parent" label="Parent department" value={form.values.parentDepartment} onChange={(event) => changeField("parentDepartment", event.target.value)}>
              <option value="">No parent</option>
              {activeDepartments.filter((item) => item._id !== form.department?._id).map((department) => <option key={department._id} value={department._id}>{department.name}</option>)}
            </SelectField>
            <SelectField id="department-manager" label="Manager" value={form.values.manager} onChange={(event) => changeField("manager", event.target.value)}>
              <option value="">Unassigned</option>
              {activeUsers.map((user) => <option key={user.id} value={user.id}>{managerName(user)}</option>)}
            </SelectField>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
              <input checked={form.values.isActive} className="h-4 w-4 accent-brand-600" onChange={(event) => changeField("isActive", event.target.checked)} type="checkbox" />
              Department is active
            </label>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2">
              <Button disabled={saving} onClick={() => setForm(null)} type="button" variant="secondary">Cancel</Button>
              <Button disabled={saving} type="submit">{saving ? "Saving…" : form.mode === "create" ? "Create department" : "Save department"}</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => !saving && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete department?"
        description={deleteTarget ? `${deleteTarget.name} can only be deleted if it has no users, employees, child departments, tasks, budgets, expenses, or purchase requests.` : ""}
        confirmLabel="Delete department"
        loading={saving}
      />
    </div>
  );
}
