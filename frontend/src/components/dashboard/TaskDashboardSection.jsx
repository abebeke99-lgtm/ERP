import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Alert from "../common/Alert.jsx";
import DashboardCard from "../common/DashboardCard.jsx";
import EmptyState from "../common/EmptyState.jsx";
import StatusBadge from "../common/StatusBadge.jsx";
import FeedbackMessage from "../FeedbackMessage.jsx";
import Loader from "../Loader.jsx";
import StatsCard from "../StatsCard.jsx";
import NotificationList from "../tasks/NotificationList.jsx";
import TaskDetails from "../tasks/TaskDetails.jsx";
import TaskForm from "../tasks/TaskForm.jsx";
import QuickActions from "./QuickActions.jsx";
import TaskSummaryCharts from "./TaskSummaryCharts.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getApiError } from "../../services/api.js";
import {
  createTask,
  getTaskActivity,
  getTaskSummary,
  listNotifications,
  listTasks,
  markNotificationRead,
  updateTask,
  updateTaskStatus
} from "../../services/taskService.js";

function shortDate(value) {
  if (!value) return "No due date";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "No due date" : date.toLocaleDateString();
}

function statusTone(status) {
  if (status === "completed") return "success";
  if (status === "overdue") return "error";
  if (status === "in_progress") return "info";
  return "warning";
}

function activityVerb(action) {
  const verbs = {
    "task.created": "created",
    "task.updated": "updated",
    "task.status_changed": "changed status on",
    "task.deleted": "deleted"
  };
  return verbs[action] || "updated";
}

export default function TaskDashboardSection({ roleMenu }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const tasksPath = roleMenu.pages.find((page) => page.label === "My Tasks")?.path;
  const managementPath = roleMenu.pages.find((page) => page.label === "To-Do Management")?.path || tasksPath;
  const calendarPath = roleMenu.pages.find((page) => page.label === "Task Calendar")?.path;
  const deadlinesPath = roleMenu.pages.find((page) => page.label === "Upcoming Deadlines")?.path || tasksPath;
  const notificationsPath = roleMenu.pages.find((page) => page.label === "Notifications")?.path;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [taskForm, setTaskForm] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    Promise.all([
      getTaskSummary(),
      listTasks({ limit: 5, sortBy: "updatedAt", sortOrder: "desc" }),
      listTasks({ limit: 5, due: "upcoming", sortBy: "dueDate", sortOrder: "asc" }),
      getTaskActivity(),
      listNotifications({ limit: 5 })
    ]).then(([summary, recentResult, upcomingResult, activity, notificationResult]) => {
      if (!active) return;
      setData({
        summary,
        recentTasks: recentResult.tasks,
        upcomingTasks: upcomingResult.tasks,
        activity,
        notifications: notificationResult.notifications,
        unreadCount: notificationResult.unreadCount,
        canAssign: recentResult.capabilities.canAssign
      });
    }).catch((requestError) => {
      if (active) setError(getApiError(requestError));
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => { active = false; };
  }, [refreshVersion]);

  async function saveTask(values) {
    if (taskForm.task) await updateTask(taskForm.task._id, values);
    else await createTask(values);
    setTaskForm(null);
    setSelectedTask(null);
    setNotice(taskForm.task ? "Task updated." : "Task created.");
    setRefreshVersion((version) => version + 1);
  }

  async function changeStatus(task, status) {
    try {
      await updateTaskStatus(task._id, status);
      setNotice("Task status updated.");
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  }

  async function markRead(notification) {
    try {
      const updated = await markNotificationRead(notification._id);
      setData((current) => current && ({
        ...current,
        notifications: current.notifications.map((item) => item._id === updated._id ? updated : item),
        unreadCount: Math.max(0, current.unreadCount - (notification.readAt ? 0 : 1))
      }));
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  }

  return (
    <section className="space-y-5" aria-labelledby="task-dashboard-title">
      <div>
        <h2 id="task-dashboard-title" className="text-xl font-bold tracking-tight text-slate-900">Tasks and to-do</h2>
        <p className="mt-1 text-sm text-slate-600">Live task activity from your authorized workspace.</p>
      </div>

      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <FeedbackMessage>{error}</FeedbackMessage>}
      {loading ? <Loader label="Loading your task dashboard…" /> : data ? (
        <>
          <section aria-label="Task totals" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {[
              ["Total tasks", data.summary.total, "tasks"],
              ["Pending", data.summary.pending, "requests"],
              ["In progress", data.summary.inProgress, "tracking"],
              ["Due today", data.summary.dueToday, "calendar"],
              ["Overdue", data.summary.overdue, "alerts"]
            ].map(([label, count, icon]) => (
              <StatsCard key={label} label={label} value={String(count)} note="Authorized tasks" icon={icon} />
            ))}
          </section>

          <QuickActions tasksPath={tasksPath} calendarPath={calendarPath} notificationsPath={notificationsPath} onCreateTask={() => setTaskForm({ task: null })} />
          <TaskSummaryCharts summary={data.summary} tasksPath={managementPath} />

          <div className="grid gap-4 xl:grid-cols-2">
            <DashboardCard title="Upcoming deadlines" icon="alerts" description="Tasks due within the next seven days.">
              {data.upcomingTasks.length ? (
                <ul className="divide-y divide-slate-100">
                  {data.upcomingTasks.map((task) => (
                    <li key={task._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <button type="button" className="min-w-0 text-left" onClick={() => setSelectedTask(task)}>
                        <span className="block truncate text-sm font-semibold text-slate-800 hover:text-brand-700">{task.title}</span>
                        <span className="mt-1 block text-xs text-slate-500">Due {shortDate(task.dueDate)}</span>
                      </button>
                      <StatusBadge tone={statusTone(task.status)}>{task.status.replace("_", " ")}</StatusBadge>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState title="No upcoming deadlines" description="Tasks due in the next seven days will appear here." icon="calendar" />}
              <Link className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:text-brand-800 hover:underline" to={deadlinesPath}>View all upcoming tasks</Link>
            </DashboardCard>

            <DashboardCard title="Recent tasks" icon="tasks" description="Recently updated tasks in your scope.">
              {data.recentTasks.length ? (
                <ul className="divide-y divide-slate-100">
                  {data.recentTasks.map((task) => (
                    <li key={task._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <button type="button" className="min-w-0 text-left" onClick={() => setSelectedTask(task)}>
                        <span className="block truncate text-sm font-semibold text-slate-800 hover:text-brand-700">{task.title}</span>
                        <span className="mt-1 block text-xs text-slate-500">Due {shortDate(task.dueDate)}</span>
                      </button>
                      {task.permissions?.canChangeStatus && task.status !== "completed" ? (
                        <button className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50" type="button" onClick={() => changeStatus(task, task.status === "pending" ? "in_progress" : "completed")}>
                          {task.status === "pending" ? "Start" : "Complete"}
                        </button>
                      ) : <StatusBadge tone={statusTone(task.status)}>{task.status.replace("_", " ")}</StatusBadge>}
                    </li>
                  ))}
                </ul>
              ) : <EmptyState title="No tasks yet" description="Create a task or review your task list." icon="tasks" />}
              <Link className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:text-brand-800 hover:underline" to={managementPath}>Open task management</Link>
            </DashboardCard>

            <DashboardCard title="Recent task activity" icon="history" description="Changes to tasks you can access.">
              {data.activity.length ? (
                <ol className="space-y-3">
                  {data.activity.slice(0, 5).map((entry) => (
                    <li key={entry.id} className="flex gap-3 text-sm">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                      <div className="min-w-0">
                        <p className="text-slate-700"><span className="font-semibold text-slate-900">{entry.actor || "A user"}</span> {activityVerb(entry.action)} a task</p>
                        <p className="mt-0.5 text-xs text-slate-500">{new Date(entry.occurredAt).toLocaleString()}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : <EmptyState title="No recent activity" description="Changes to tasks in your authorized scope will be listed here." icon="history" />}
              <Link className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:text-brand-800 hover:underline" to={managementPath}>Review tasks</Link>
            </DashboardCard>

            <DashboardCard title={`Notifications${data.unreadCount ? ` (${data.unreadCount} unread)` : ""}`} icon="notifications" description="Assignments and reminders for your account.">
              <NotificationList
                notifications={data.notifications}
                onRead={markRead}
                onOpen={(notification) => {
                  if (!notification.readAt) markRead(notification);
                  const taskId = notification.sourceTask?._id || notification.sourceTask;
                  navigate(taskId ? `${tasksPath}?task=${taskId}` : tasksPath);
                }}
                emptyMessage="Task assignments and reminders will appear here."
              />
              <Link className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:text-brand-800 hover:underline" to={notificationsPath}>Open notifications</Link>
            </DashboardCard>
          </div>
        </>
      ) : (
        <EmptyState title="Task dashboard unavailable" description="Task data could not be loaded. Use the task pages to retry or contact your administrator." icon="tasks" />
      )}

      {taskForm && <TaskForm user={user} canAssign={data?.canAssign || false} task={taskForm.task} onClose={() => setTaskForm(null)} onSave={saveTask} />}
      {selectedTask && (
        <TaskDetails
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onEdit={(task) => {
            setSelectedTask(null);
            setTaskForm({ task });
          }}
        />
      )}
    </section>
  );
}
