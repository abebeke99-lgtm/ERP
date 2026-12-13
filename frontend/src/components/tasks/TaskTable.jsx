import DataTable from "../DataTable.jsx";
import StatusBadge from "../common/StatusBadge.jsx";

const priorityTones = {
  low: "neutral",
  medium: "info",
  high: "warning",
  urgent: "error"
};

function displayName(user) {
  if (!user || typeof user !== "object") return "—";
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || user.email || "—";
}

function dateLabel(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function statusTone(status) {
  if (status === "completed") return "success";
  if (status === "overdue") return "error";
  if (status === "in_progress") return "info";
  return "warning";
}

export default function TaskTable({ tasks, onEdit, onDelete, onStatusChange, onDetails, busyTaskId }) {
  const rows = tasks.map((task) => ({
    id: task._id,
    title: (
      <button type="button" className="max-w-56 truncate rounded text-left font-semibold text-brand-700 hover:text-brand-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => onDetails(task)}>
        {task.title}
      </button>
    ),
    description: <span className="block max-w-60 truncate text-slate-500">{task.description || "—"}</span>,
    assignedTo: <span className="text-slate-700">{displayName(task.assignedTo)}</span>,
    priority: <StatusBadge tone={priorityTones[task.priority] || "neutral"}>{task.priority}</StatusBadge>,
    startDate: <span className="text-xs text-slate-600">{dateLabel(task.startDate)}</span>,
    dueDate: <span className="text-xs text-slate-600">{dateLabel(task.dueDate)}</span>,
    status: task.permissions?.canChangeStatus ? (
      <select
        aria-label={`Change status for ${task.title}`}
        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={busyTaskId === task._id}
        value={task.status}
        onChange={(event) => onStatusChange(task, event.target.value)}
      >
        {task.status === "overdue" && <option value="overdue" disabled>Overdue</option>}
        <option value="pending">Pending</option>
        <option value="in_progress">In Progress</option>
        <option value="completed">Completed</option>
      </select>
    ) : <StatusBadge tone={statusTone(task.status)}>{task.status.replace("_", " ")}</StatusBadge>,
    actions: (
      <div className="flex items-center gap-1">
        {task.permissions?.canEdit && (
          <button type="button" className="rounded-md px-2 py-1.5 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => onEdit(task)}>Edit</button>
        )}
        {task.permissions?.canDelete && (
          <button type="button" className="rounded-md px-2 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500" onClick={() => onDelete(task)}>Delete</button>
        )}
      </div>
    )
  }));
  const columns = [
    { key: "title", label: "Task" },
    { key: "description", label: "Description" },
    { key: "assignedTo", label: "Assigned user" },
    { key: "priority", label: "Priority" },
    { key: "startDate", label: "Start date" },
    { key: "dueDate", label: "Due date" },
    { key: "status", label: "Status" },
    { key: "actions", label: "Actions" }
  ];

  return <DataTable columns={columns} rows={rows} searchable={false} emptyMessage="No tasks match the selected filters." />;
}
