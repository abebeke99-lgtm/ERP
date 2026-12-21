import { useEffect, useState, type FormEvent } from "react";
import Alert from "../components/common/Alert";
import Button from "../components/common/Button";
import ConfirmationDialog from "../components/common/ConfirmationDialog";
import Modal from "../components/common/Modal";
import SelectField from "../components/common/SelectField";
import InputField from "../components/common/InputField";
import EmptyState from "../components/common/EmptyState";
import PageHeader from "../components/common/PageHeader";
import Pagination from "../components/common/Pagination";
import StatusBadge from "../components/common/StatusBadge";
import StatsCard from "../components/StatsCard";
import DataTable from "../components/DataTable";
import FeedbackMessage from "../components/FeedbackMessage";
import Loader from "../components/Loader";
import { getApiError } from "../services/api.ts";
import { isValidPassword, PASSWORD_POLICY_MESSAGE } from "../services/passwordPolicy.js";
import {
  createAdminUser,
  getAdminUserSummary,
  listAdminDepartments,
  listAdminRoles,
  listAdminUserHistory,
  listAdminUsers,
  resetAdminUserPassword,
  updateAdminUser
} from "../services/adminService.ts";

const USER_STATUSES = [
  { value: "active", label: "Active" },
  { value: "invited", label: "Invited" },
  { value: "suspended", label: "Suspended" }
];

function nameOf(user) {
  if (!user || typeof user !== "object") return "Unnamed user";
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || "Unnamed user";
}

function dateLabel(value) {
  if (!value) return "Never";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Never" : date.toLocaleString();
}

function statusTone(status) {
  return status === "active" ? "success" : status === "invited" ? "warning" : "error";
}

function isAdminUserRecord(user) {
  return user !== null
    && typeof user === "object"
    && !Array.isArray(user)
    && typeof user.id === "string";
}

function isPagination(value) {
  return value !== null
    && typeof value === "object"
    && Number.isInteger(value.page)
    && value.page > 0
    && Number.isInteger(value.pages)
    && value.pages >= 0
    && Number.isInteger(value.total)
    && value.total >= 0;
}

function newUserValues(roles) {
  const employeeRole = roles.find((role) => role.slug === "employee" && (role.isActive ?? true));
  return {
    username: "",
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: employeeRole?.id || roles[0]?.id || "",
    department: "",
    status: "active"
  };
}

export default function AdminUsersPage({ page }) {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, pages: 0, total: 0 });
  const [currentPage, setCurrentPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetValues, setResetValues] = useState({ password: "", confirmPassword: "" });
  const [statusTarget, setStatusTarget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [roleFilter, setRoleFilter] = useState("");
  const [statusControl, setStatusControl] = useState("all");
  const [sortBy, setSortBy] = useState<"createdAt" | "email" | "status" | "lastLoginAt">("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [confirmSave, setConfirmSave] = useState(false);

  const pageStatusFilter = {
    "Active Users": "active",
    "Inactive Users": "inactive",
    "Suspended Accounts": "suspended"
  }[page.label];
  const statusFilter = pageStatusFilter || (statusControl === "all" ? undefined : statusControl);

  useEffect(() => {
    if (page.label === "Add User") {
      setForm((current) => current?.mode === "create"
        ? current
        : { mode: "create", user: null, values: newUserValues(roles) });
    } else {
      setForm(null);
    }
  }, [page.label]);

  useEffect(() => {
    const employeeRole = roles.find((role) => role.slug === "employee") || roles[0];
    if (!employeeRole) return;
    setForm((current) => current?.mode === "create" && !current.values.role
      ? { ...current, values: { ...current.values, role: employeeRole.id } }
      : current);
  }, [roles]);

  useEffect(() => {
    let active = true;
    Promise.all([
      listAdminRoles(),
      listAdminDepartments({ isActive: true, limit: 100 })
    ]).then(([nextRoles, departmentResult]) => {
      if (!active) return;
      setRoles(nextRoles);
      setDepartments(departmentResult.departments);
    }).catch((requestError) => {
      if (active) setError(getApiError(requestError));
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([
      listAdminUsers({
        page: currentPage,
        limit: 20,
        q: search || undefined,
        status: statusFilter,
        role: roleFilter || undefined,
        sortBy,
        sortOrder
      }),
      getAdminUserSummary()
    ]).then(([result, nextSummary]) => {
      if (!active) return;
      if (!Array.isArray(result?.users)
        || result.users.some((user) => !isAdminUserRecord(user))
        || !isPagination(result.pagination)) {
        setUsers([]);
        setPagination({ page: currentPage, pages: 0, total: 0 });
        setSummary(nextSummary);
        setError("The server returned an invalid user list. Refresh the page and try again.");
        return;
      }
      setUsers(result.users);
      setPagination(result.pagination);
      setSummary(nextSummary);
    }).catch((requestError) => {
      if (active) setError(getApiError(requestError));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [currentPage, refreshVersion, roleFilter, search, sortBy, sortOrder, statusFilter]);

  function openCreateForm() {
    setForm({ mode: "create", user: null, values: newUserValues(roles) });
  }

  function openEditForm(user) {
    setForm({
      mode: "edit",
      user,
      values: {
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role?.id || "",
        department: user.department?.id || "",
        status: user.status
      }
    });
  }

  function updateForm(field, value) {
    setForm((current) => ({ ...current, values: { ...current.values, [field]: value } }));
  }

  async function saveUser(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (form.mode === "create" && !isValidPassword(form.values.password)) {
      setError(PASSWORD_POLICY_MESSAGE);
      return;
    }
    const { confirmPassword, ...values } = form.values;
    if (form.mode === "create" && values.password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    const roleChanged = form.mode === "edit" && values.role !== (form.user.role?.id || "");
    const statusChanged = form.mode === "edit" && values.status !== form.user.status;
    if ((roleChanged || statusChanged) && !confirmSave) {
      setConfirmSave(true);
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (!values.department) values.department = null;
      if (form.mode === "create") await createAdminUser(values);
      else await updateAdminUser(form.user.id, values);
      setForm(null);
      setConfirmSave(false);
      setNotice(form.mode === "create" ? "User account created." : "User account updated.");
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function savePassword(event) {
    event.preventDefault();
    if (!isValidPassword(resetValues.password)) {
      setError(PASSWORD_POLICY_MESSAGE);
      return;
    }
    if (resetValues.password !== resetValues.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await resetAdminUserPassword(resetTarget.id, resetValues.password);
      setResetTarget(null);
      setResetValues({ password: "", confirmPassword: "" });
      setNotice(`Password reset for ${nameOf(resetTarget)}. Their existing sessions have been revoked.`);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus() {
    const target = statusTarget;
    if (!target?.user || typeof target.user.id !== "string") {
      setError("The selected user is no longer available. Refresh the page and try again.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await updateAdminUser(target.user.id, { status: target.status });
      setNotice(`${nameOf(target.user)} is now ${target.status}.`);
      setStatusTarget(null);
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

  const rows = users.map((user) => ({
    id: user.id,
    name: <div><p className="font-semibold text-slate-800">{nameOf(user)}</p><p className="text-xs text-slate-500">@{user.username}</p></div>,
    email: user.email,
    role: user.role?.name || "Unassigned",
    department: user.department?.name || "—",
    status: <StatusBadge tone={statusTone(user.status)}>{user.status}</StatusBadge>,
    lastLogin: dateLabel(user.lastLoginAt),
    actions: (
      <div className="flex flex-wrap gap-1">
        <button className="rounded-md px-2 py-1 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => openEditForm(user)} type="button">Edit</button>
        <button className="rounded-md px-2 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => { setResetTarget(user); setResetValues({ password: "", confirmPassword: "" }); }} type="button">Reset password</button>
        {user.status === "active" ? (
          <button className="rounded-md px-2 py-1 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500" onClick={() => setStatusTarget({ user, status: "suspended" })} type="button">Suspend</button>
        ) : (
          <button className="rounded-md px-2 py-1 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500" onClick={() => setStatusTarget({ user, status: "active" })} type="button">Activate</button>
        )}
      </div>
    )
  }));
  const columns = [
    { key: "name", label: "User" },
    { key: "email", label: "Email" },
    { key: "role", label: "Role" },
    { key: "department", label: "Department" },
    { key: "status", label: "Status" },
    { key: "lastLogin", label: "Last sign in" },
    { key: "actions", label: "Actions" }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        actions={<Button onClick={openCreateForm}>Add user</Button>}
        description="Create and maintain accounts, assign roles and departments, and revoke access when required."
        eyebrow="Administrator"
        title={page.label}
      />
      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <FeedbackMessage>{error}</FeedbackMessage>}

      <section aria-label="User summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Total users", summary?.total],
          ["Active users", summary?.active],
          ["Invited", summary?.invited],
          ["Suspended", summary?.suspended]
        ].map(([label, value]) => <StatsCard key={label} label={label} value={loading ? "…" : String(value ?? "—")} note="Live account data" icon="users" />)}
      </section>

      <section className="surface-card p-4 sm:p-5">
        <form className="grid gap-3 md:grid-cols-5 md:items-end" onSubmit={submitSearch}>
          <InputField className="md:col-span-2" id="admin-user-search" label="Search users" maxLength={100} onChange={(event) => setSearchInput(event.target.value)} placeholder="Name, username, or email" type="search" value={searchInput} />
          <SelectField id="user-filter-role" label="Role" value={roleFilter} onChange={(e) => { setCurrentPage(1); setRoleFilter(e.target.value); }}>
            <option value="">All roles</option>
            {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
          </SelectField>
          <SelectField id="user-filter-status" label="Status" value={pageStatusFilter || statusControl} disabled={Boolean(pageStatusFilter)} onChange={(e) => { setCurrentPage(1); setStatusControl(e.target.value); }}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="invited">Invited</option>
            <option value="suspended">Suspended</option>
            <option value="inactive">Inactive (invited/suspended)</option>
          </SelectField>
          <div className="flex gap-2"><Button type="submit">Search</Button><Button type="button" variant="secondary" onClick={() => { setSearchInput(""); setSearch(""); setRoleFilter(""); setStatusControl("all"); setCurrentPage(1); }}>Clear</Button></div>
          <SelectField id="user-sort-by" label="Sort by" value={sortBy} onChange={(e) => { setCurrentPage(1); setSortBy(e.target.value as "createdAt" | "email" | "status" | "lastLoginAt"); }}>
            <option value="createdAt">Created date</option><option value="email">Email</option><option value="status">Status</option><option value="lastLoginAt">Last sign in</option>
          </SelectField>
          <SelectField id="user-sort-order" label="Order" value={sortOrder} onChange={(e) => { setCurrentPage(1); setSortOrder(e.target.value as "asc" | "desc"); }}>
            <option value="desc">Descending</option><option value="asc">Ascending</option>
          </SelectField>
        </form>
      </section>

      <section aria-busy={loading} className="surface-card p-4 sm:p-5" aria-label="User accounts">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">{statusFilter ? `${page.label}` : "All accounts"}</h2>
            <p className="mt-1 text-sm text-slate-500">{loading ? "Loading accounts…" : `${pagination.total} account${pagination.total === 1 ? "" : "s"}`}</p>
          </div>
          {statusFilter && <StatusBadge>{statusFilter}</StatusBadge>}
        </div>
        {loading ? <Loader label="Loading user accounts…" /> : users.length === 0 ? (
          <EmptyState
            action={search ? <Button onClick={() => { setSearchInput(""); setSearch(""); setCurrentPage(1); }} type="button" variant="secondary">Clear search</Button> : undefined}
            description={search ? "No accounts match your search." : "No user accounts are available in this view."}
            icon="users"
            title={search ? "No matching accounts" : "No accounts"}
          />
        ) : (
          <DataTable columns={columns} rows={rows} pageSize={100} searchable={false} emptyMessage="No users match this view." />
        )}
        {!loading && pagination.pages > 1 && <Pagination currentPage={pagination.page} totalPages={pagination.pages} onPageChange={setCurrentPage} className="mt-4" />}
      </section>

      <Modal
        open={Boolean(form)}
        onClose={() => { if (!saving) { setForm(null); setConfirmSave(false); } }}
        title={form?.mode === "create" ? "Create user account" : "Edit user account"}
        description="Account changes are audited. Passwords are hashed and never returned by the API."
        className="max-w-2xl"
      >
        {form && (
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={saveUser}>
            <InputField id="username" label="Username" maxLength={32} required value={form.values.username} onChange={(event) => updateForm("username", event.target.value)} />
            <InputField id="email" label="Email" maxLength={254} required type="email" value={form.values.email} onChange={(event) => updateForm("email", event.target.value)} />
            <InputField id="first-name" label="First name" maxLength={80} required value={form.values.firstName} onChange={(event) => updateForm("firstName", event.target.value)} />
            <InputField id="last-name" label="Last name" maxLength={80} required value={form.values.lastName} onChange={(event) => updateForm("lastName", event.target.value)} />
            <SelectField id="user-role" label="Role" required value={form.values.role} onChange={(event) => updateForm("role", event.target.value)}>
              <option value="">Select a role</option>
              {roles.filter((role) => role.isActive ?? true).map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
            </SelectField>
            <SelectField id="user-department" label="Department" value={form.values.department} onChange={(event) => updateForm("department", event.target.value)}>
              <option value="">No department</option>
              {departments.map((department) => <option key={department._id} value={department._id}>{department.name}</option>)}
            </SelectField>
            {form.mode === "edit" && (
              <SelectField id="user-status" label="Account status" required value={form.values.status} onChange={(event) => updateForm("status", event.target.value)}>
                {USER_STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
              </SelectField>
            )}
            {form.mode === "create" && (
              <>
                <InputField id="initial-password" label="Initial password" hint={PASSWORD_POLICY_MESSAGE} minLength={6} maxLength={12} onInvalid={(event) => event.currentTarget.setCustomValidity(PASSWORD_POLICY_MESSAGE)} required type="password" value={form.values.password} onChange={(event) => { event.currentTarget.setCustomValidity(""); updateForm("password", event.target.value); }} />
                <InputField id="confirm-password" label="Confirm password" minLength={6} maxLength={12} onInvalid={(event) => event.currentTarget.setCustomValidity(PASSWORD_POLICY_MESSAGE)} required type="password" value={form.values.confirmPassword} onChange={(event) => { event.currentTarget.setCustomValidity(""); updateForm("confirmPassword", event.target.value); }} />
                <SelectField id="new-user-status" label="Account status" required value={form.values.status} onChange={(event) => updateForm("status", event.target.value)}>
                  {USER_STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
                </SelectField>
              </>
            )}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2">
              <Button disabled={saving} onClick={() => setForm(null)} type="button" variant="secondary">Cancel</Button>
              <Button disabled={saving} type="submit">{saving ? "Saving…" : form.mode === "create" ? "Create account" : "Save changes"}</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => !saving && setResetTarget(null)}
        title="Reset user password"
        description={resetTarget ? `Set a new password for ${nameOf(resetTarget)}. Their active JWT sessions will be revoked.` : ""}
      >
        <form className="space-y-4" onSubmit={savePassword}>
          <InputField id="reset-password" label="New password" hint={PASSWORD_POLICY_MESSAGE} minLength={6} maxLength={12} onInvalid={(event) => event.currentTarget.setCustomValidity(PASSWORD_POLICY_MESSAGE)} required type="password" value={resetValues.password} onChange={(event) => { event.currentTarget.setCustomValidity(""); setResetValues((current) => ({ ...current, password: event.target.value })); }} />
          <InputField id="reset-password-confirm" label="Confirm new password" minLength={6} maxLength={12} onInvalid={(event) => event.currentTarget.setCustomValidity(PASSWORD_POLICY_MESSAGE)} required type="password" value={resetValues.confirmPassword} onChange={(event) => { event.currentTarget.setCustomValidity(""); setResetValues((current) => ({ ...current, confirmPassword: event.target.value })); }} />
          <div className="flex justify-end gap-2">
            <Button disabled={saving} onClick={() => setResetTarget(null)} type="button" variant="secondary">Cancel</Button>
            <Button disabled={saving} type="submit">{saving ? "Resetting…" : "Reset password"}</Button>
          </div>
        </form>
      </Modal>


      <ConfirmationDialog
        open={confirmSave && Boolean(form?.mode === "edit")}
        onClose={() => setConfirmSave(false)}
        onConfirm={() => saveUser()}
        title="Confirm role or status change?"
        description="Changing a role or account status is audited and may revoke active sessions."
        confirmLabel="Apply changes"
        loading={saving}
      />

      {statusTarget?.user && (
        <ConfirmationDialog
          open
          onClose={() => !saving && setStatusTarget(null)}
          onConfirm={changeStatus}
          title={statusTarget.status === "suspended" ? "Suspend this account?" : "Activate this account?"}
          description={statusTarget.status === "suspended"
            ? `${nameOf(statusTarget.user)} will be signed out and will no longer be able to authenticate.`
            : `${nameOf(statusTarget.user)} will be able to sign in again.`}
          confirmLabel={statusTarget.status === "suspended" ? "Suspend account" : "Activate account"}
          variant={statusTarget.status === "suspended" ? "danger" : "success"}
          loading={saving}
        />
      )}
    </div>
  );
}
