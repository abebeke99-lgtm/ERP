import StatusBadge from "../common/StatusBadge.jsx";
import Icon from "../Icon.jsx";

function displayName(user) {
  if (!user || typeof user !== "object") return "—";
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || user.email || "—";
}

function dateLabel(value) {
  if (!value) return "Not set";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not set" : date.toLocaleString();
}

function Detail({ label, value }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-slate-800">{value}</dd>
    </div>
  );
}

export default function TaskDetails({ task, onClose, onEdit }) {
  if (!task) return null;
  const tone = task.status === "completed" ? "success" : task.status === "overdue" ? "error" : task.status === "in_progress" ? "info" : "warning";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
      <section aria-labelledby="task-details-title" aria-modal="true" className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl" role="dialog">
        <div aria-hidden="true" className="h-1.5 w-full bg-gradient-to-r from-brand-500 via-brand-600 to-brand-700" />
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">Task details</p>
            <h2 id="task-details-title" className="mt-1 break-words text-xl font-bold tracking-tight text-slate-900">{task.title}</h2>
          </div>
          <button type="button" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800" onClick={onClose} aria-label="Close task details">
            <Icon className="h-4 w-4" name="close" />
          </button>
        </div>

        <div className="max-h-[calc(100dvh-10rem)] overflow-y-auto px-5 py-5 sm:px-7">
          <div className="flex flex-wrap gap-2">
            <StatusBadge tone={tone}>{task.status.replace("_", " ")}</StatusBadge>
            <StatusBadge>{task.priority} priority</StatusBadge>
            <StatusBadge>{task.category || "general"}</StatusBadge>
          </div>

          <p className="mt-5 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm leading-6 text-slate-700">{task.description || "No description provided."}</p>

          <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <Detail label="Assigned to" value={displayName(task.assignedTo)} />
            <Detail label="Created by" value={displayName(task.createdBy)} />
            <Detail label="Start" value={dateLabel(task.startDate)} />
            <Detail label="Due" value={dateLabel(task.dueDate)} />
            <Detail label="Reminder" value={dateLabel(task.reminderAt)} />
            <Detail label="Completed" value={dateLabel(task.completedAt)} />
          </dl>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4 sm:px-7">
          {task.permissions?.canEdit && <button type="button" className="primary-button" onClick={() => onEdit(task)}>Edit task</button>}
          <button type="button" className="secondary-button" onClick={onClose}>Close</button>
        </div>
      </section>
    </div>
  );
}
