import { Link } from "react-router-dom";
import DashboardCard from "../common/DashboardCard.jsx";

const taskStatuses = [
  { key: "pending", label: "Pending", color: "bg-amber-500" },
  { key: "in_progress", label: "In progress", color: "bg-brand-500" },
  { key: "completed", label: "Completed", color: "bg-emerald-600" },
  { key: "overdue", label: "Overdue", color: "bg-red-600" }
];

export default function TaskSummaryCharts({ summary, tasksPath }) {
  const maximum = Math.max(1, summary.pending, summary.inProgress, summary.completed, summary.overdue);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <DashboardCard title="Task progress" icon="completed" description="Completion across tasks visible to you.">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="text-slate-600">{summary.completed} of {summary.total} tasks completed</span>
          <span className="font-semibold text-slate-900">{summary.completionRate}%</span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Task completion rate" aria-valuemin={0} aria-valuemax={100} aria-valuenow={summary.completionRate}>
          <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${summary.completionRate}%` }} />
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">Completion rate uses tasks visible to your account.</p>
      </DashboardCard>

      <DashboardCard title="Tasks by status" icon="tasks" description="Select a status to open its task list.">
        <div className="space-y-3">
          {taskStatuses.map((status) => {
            const count = status.key === "in_progress" ? summary.inProgress : summary[status.key];
            return (
              <Link key={status.key} to={`${tasksPath}?status=${status.key}`} className="group grid grid-cols-[6rem_1fr_2rem] items-center gap-3 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
                <span className="text-xs font-medium text-slate-600 group-hover:text-brand-700">{status.label}</span>
                <span className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <span className={`block h-full rounded-full ${status.color} transition-all`} style={{ width: `${Math.min(100, (count / maximum) * 100)}%` }} />
                </span>
                <span className="text-right text-xs font-semibold text-slate-900">{count}</span>
              </Link>
            );
          })}
        </div>
      </DashboardCard>
    </div>
  );
}
