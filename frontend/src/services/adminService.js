import { api } from "./api.js";

export async function listAdminUsers(params = {}) {
  const { data } = await api.get("/admin/users", { params });
  return data;
}

export async function getAdminUserSummary() {
  const { data } = await api.get("/admin/users/summary");
  return data;
}

export async function createAdminUser(user) {
  const { data } = await api.post("/admin/users", user);
  return data.user;
}

export async function updateAdminUser(id, user) {
  const { data } = await api.patch(`/admin/users/${id}`, user);
  return data.user;
}

export async function resetAdminUserPassword(id, password) {
  await api.patch(`/admin/users/${id}/password`, { password });
}

export async function listAdminRoles() {
  const { data } = await api.get("/admin/roles");
  return data.roles;
}

export async function createAdminRole(role) {
  const { data } = await api.post("/admin/roles", role);
  return data.role;
}

export async function updateAdminRole(id, role) {
  const { data } = await api.patch(`/admin/roles/${id}`, role);
  return data.role;
}

export async function deleteAdminRole(id) {
  await api.delete(`/admin/roles/${id}`);
}

export async function listAdminPermissions() {
  const { data } = await api.get("/admin/permissions");
  return data.permissions;
}

export async function createAdminPermission(permission) {
  const { data } = await api.post("/admin/permissions", permission);
  return data.permission;
}

export async function updateAdminPermission(id, permission) {
  const { data } = await api.patch(`/admin/permissions/${id}`, permission);
  return data.permission;
}

export async function deleteAdminPermission(id) {
  await api.delete(`/admin/permissions/${id}`);
}

export async function listAdminDepartments(params = {}) {
  const { data } = await api.get("/admin/departments", { params });
  return data;
}

export async function createAdminDepartment(department) {
  const { data } = await api.post("/admin/departments", department);
  return data.department;
}

export async function updateAdminDepartment(id, department) {
  const { data } = await api.patch(`/admin/departments/${id}`, department);
  return data.department;
}

export async function deleteAdminDepartment(id) {
  await api.delete(`/admin/departments/${id}`);
}
