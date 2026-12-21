import { api } from "./api";

export interface AdminListParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  role?: string;
  department?: string;
  isActive?: boolean;
  sortBy?: "createdAt" | "email" | "status" | "lastLoginAt";
  sortOrder?: "asc" | "desc";
}

export interface Pagination {
  page: number;
  pages: number;
  total: number;
}

export interface AdminUser {
  id: string;
  _id: string;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  status: string;
  role: { id: string; _id: string; name: string; slug: string } | null;
  department: { id: string; _id: string; name: string; code: string } | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPermission {
  id: string;
  _id: string;
  resource: string;
  action: string;
  description: string | null;
}

export interface AdminRole {
  id: string;
  _id: string;
  name: string;
  slug: string;
  description: string | null;
  isSystem: boolean;
<<<<<<< HEAD
  isActive: boolean;
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  userCount: number;
  permissions: AdminPermission[];
}

export interface AdminDepartment {
  id: string;
  _id: string;
  name: string;
  code: string;
  description: string | null;
  isActive: boolean;
  parentDepartment: { id: string; _id: string; name: string; code: string } | null;
  manager: { id: string; _id: string; username: string; firstName: string; lastName: string; email: string } | null;
}

type PageResult<T, Key extends string> = {
  pagination: Pagination;
} & Record<Key, T[]>;

export async function listAdminUsers(params: AdminListParams = {}): Promise<PageResult<AdminUser, "users">> {
  const { data } = await api.get<PageResult<AdminUser, "users">>("/admin/users", { params });
  return data;
}

export async function getAdminUserSummary(): Promise<Record<string, number>> {
  const { data } = await api.get<Record<string, number>>("/admin/users/summary");
  return data;
}

export async function createAdminUser(user: Record<string, unknown>): Promise<AdminUser> {
  const { data } = await api.post<{ user: AdminUser }>("/admin/users", user);
  return data.user;
}

export async function updateAdminUser(id: string, user: Record<string, unknown>): Promise<AdminUser> {
  const { data } = await api.patch<{ user: AdminUser }>(`/admin/users/${id}`, user);
  return data.user;
}

export async function resetAdminUserPassword(id: string, password: string): Promise<void> {
  await api.patch(`/admin/users/${id}/password`, { password });
}

export async function listAdminRoles(): Promise<AdminRole[]> {
  const { data } = await api.get<{ roles: AdminRole[] }>("/admin/roles");
  return data.roles;
}

export async function createAdminRole(role: Record<string, unknown>): Promise<AdminRole> {
  const { data } = await api.post<{ role: AdminRole }>("/admin/roles", role);
  return data.role;
}

export async function updateAdminRole(id: string, role: Record<string, unknown>): Promise<AdminRole> {
  const { data } = await api.patch<{ role: AdminRole }>(`/admin/roles/${id}`, role);
  return data.role;
}

export async function deleteAdminRole(id: string): Promise<void> {
  await api.delete(`/admin/roles/${id}`);
}

export async function listAdminPermissions(): Promise<AdminPermission[]> {
  const { data } = await api.get<{ permissions: AdminPermission[] }>("/admin/permissions");
  return data.permissions;
}

export async function createAdminPermission(permission: Record<string, unknown>): Promise<AdminPermission> {
  const { data } = await api.post<{ permission: AdminPermission }>("/admin/permissions", permission);
  return data.permission;
}

export async function updateAdminPermission(id: string, permission: Record<string, unknown>): Promise<AdminPermission> {
  const { data } = await api.patch<{ permission: AdminPermission }>(`/admin/permissions/${id}`, permission);
  return data.permission;
}

export async function deleteAdminPermission(id: string): Promise<void> {
  await api.delete(`/admin/permissions/${id}`);
}

<<<<<<< HEAD
export interface AdminAuditLog {
  id: string;
  _id: string;
  actorRole: string;
  action: string;
  resource: string;
  resourceId: string | null;
  requestId: string | null;
  changes: unknown;
  metadata: unknown;
  occurredAt: string;
  actor: { id: string; _id: string; name: string; email: string; username: string | null; role?: { name: string; slug: string } | null } | null;
}

export async function listAdminAuditLogs(params: AdminListParams & { resource?: string; action?: string; actorId?: string; actorRole?: string } = {}): Promise<PageResult<AdminAuditLog, "logs">> {
  const { data } = await api.get<PageResult<AdminAuditLog, "logs">>("/admin/audit-logs", { params });
  return data;
}

export async function listAdminRoleHistory(id: string): Promise<AdminAuditLog[]> {
  const { data } = await api.get<{ history: AdminAuditLog[] }>(`/admin/roles/${id}/history`);
  return data.history;
}

export async function listAdminUserHistory(id: string): Promise<AdminAuditLog[]> {
  const { data } = await api.get<{ history: AdminAuditLog[] }>(`/admin/users/${id}/history`);
  return data.history;
}

=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
export async function listAdminDepartments(params: AdminListParams = {}): Promise<PageResult<AdminDepartment, "departments">> {
  const { data } = await api.get<PageResult<AdminDepartment, "departments">>("/admin/departments", { params });
  return data;
}

export async function createAdminDepartment(department: Record<string, unknown>): Promise<AdminDepartment> {
  const { data } = await api.post<{ department: AdminDepartment }>("/admin/departments", department);
  return data.department;
}

export async function updateAdminDepartment(id: string, department: Record<string, unknown>): Promise<AdminDepartment> {
  const { data } = await api.patch<{ department: AdminDepartment }>(`/admin/departments/${id}`, department);
  return data.department;
}

export async function deleteAdminDepartment(id: string): Promise<void> {
  await api.delete(`/admin/departments/${id}`);
}
