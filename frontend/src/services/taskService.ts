import { api } from "./api";

export interface TaskListParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  priority?: string;
  due?: "today" | "upcoming" | "overdue";
  from?: string;
  to?: string;
  view?: "mine" | "all";
  sortBy?: "title" | "priority" | "status" | "startDate" | "dueDate" | "createdAt" | "updatedAt";
  sortOrder?: "asc" | "desc";
}

export interface TaskUser {
  id: string;
  _id: string;
  username: string;
  firstName: string;
  lastName: string;
  email?: string;
}

export interface TaskRecord {
  id: string;
  _id: string;
  title: string;
  description: string;
  priority: string;
  category: string;
  status: string;
  startDate: string;
  dueDate: string | null;
  reminderAt: string | null;
  createdBy: TaskUser;
  assignedTo: TaskUser | null;
  updatedBy: TaskUser | null;
  permissions: { canEdit: boolean; canDelete: boolean; canChangeStatus: boolean };
}

export interface TaskPayload {
  title?: string;
  description?: string;
  priority?: string;
  category?: string;
  startDate?: string;
  dueDate?: string | null;
  reminderAt?: string | null;
  assignedTo?: string | null;
}

export interface TaskPage {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface TaskListResponse {
  tasks: TaskRecord[];
  pagination: TaskPage;
  capabilities: { canAssign: boolean };
}

export interface TaskSummary {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
  dueToday: number;
  upcoming: number;
  completionRate: number;
  byPriority: Record<string, number>;
  capabilities: { canAssign: boolean };
}

export interface NotificationRecord {
  id: string;
  _id: string;
  type: string;
  title: string;
  message: string;
  readAt: string | null;
  sourceTask?: TaskRecord | string | null;
}

export async function listTasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const { data } = await api.get<TaskListResponse>("/tasks", { params });
  return data;
}

export async function getTaskSummary(params: Pick<TaskListParams, "view"> = {}): Promise<TaskSummary> {
  const { data } = await api.get<TaskSummary>("/tasks/summary", { params });
  return data;
}

export async function getTask(id: string): Promise<TaskRecord> {
  const { data } = await api.get<{ task: TaskRecord }>(`/tasks/${id}`);
  return data.task;
}

export async function getTaskActivity(): Promise<Array<Record<string, unknown>>> {
  const { data } = await api.get<{ activity: Array<Record<string, unknown>> }>("/tasks/activity");
  return data.activity;
}

export async function listTaskAssignees(): Promise<TaskUser[]> {
  const { data } = await api.get<{ assignees: TaskUser[] }>("/tasks/assignees");
  return data.assignees;
}

export async function createTask(task: TaskPayload): Promise<TaskRecord> {
  const { data } = await api.post<{ task: TaskRecord }>("/tasks", task);
  return data.task;
}

export async function updateTask(id: string, task: TaskPayload): Promise<TaskRecord> {
  const { data } = await api.put<{ task: TaskRecord }>(`/tasks/${id}`, task);
  return data.task;
}

export async function updateTaskStatus(id: string, status: "pending" | "in_progress" | "completed"): Promise<TaskRecord> {
  const { data } = await api.patch<{ task: TaskRecord }>(`/tasks/${id}/status`, { status });
  return data.task;
}

export async function deleteTask(id: string): Promise<void> {
  await api.delete(`/tasks/${id}`);
}

export async function listNotifications(params: Pick<TaskListParams, "page" | "limit"> = {}): Promise<{ notifications: NotificationRecord[]; unreadCount: number; pagination: TaskPage }> {
  const { data } = await api.get<{ notifications: NotificationRecord[]; unreadCount: number; pagination: TaskPage }>("/notifications", { params });
  return data;
}

export async function markNotificationRead(id: string): Promise<NotificationRecord> {
  const { data } = await api.patch<{ notification: NotificationRecord }>(`/notifications/${id}/read`);
  return data.notification;
}

export async function markAllNotificationsRead(): Promise<number> {
  const { data } = await api.patch<{ updated: number }>("/notifications/read-all");
  return data.updated;
}
