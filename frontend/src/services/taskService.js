import { api } from "./api.js";

export async function listTasks(params = {}) {
  const { data } = await api.get("/tasks", { params });
  return data;
}

export async function getTaskSummary(params = {}) {
  const { data } = await api.get("/tasks/summary", { params });
  return data;
}

export async function getTask(id) {
  const { data } = await api.get(`/tasks/${id}`);
  return data.task;
}

export async function getTaskActivity() {
  const { data } = await api.get("/tasks/activity");
  return data.activity;
}

export async function listTaskAssignees() {
  const { data } = await api.get("/tasks/assignees");
  return data.assignees;
}

export async function createTask(task) {
  const { data } = await api.post("/tasks", task);
  return data.task;
}

export async function updateTask(id, task) {
  const { data } = await api.put(`/tasks/${id}`, task);
  return data.task;
}

export async function updateTaskStatus(id, status) {
  const { data } = await api.patch(`/tasks/${id}/status`, { status });
  return data.task;
}

export async function deleteTask(id) {
  await api.delete(`/tasks/${id}`);
}

export async function listNotifications(params = {}) {
  const { data } = await api.get("/notifications", { params });
  return data;
}

export async function markNotificationRead(id) {
  const { data } = await api.patch(`/notifications/${id}/read`);
  return data.notification;
}

export async function markAllNotificationsRead() {
  const { data } = await api.patch("/notifications/read-all");
  return data.updated;
}
