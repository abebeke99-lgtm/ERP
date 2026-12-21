import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import Alert from "../components/common/Alert";
import EmptyState from "../components/common/EmptyState";
import PageHeader from "../components/common/PageHeader";
import FeedbackMessage from "../components/FeedbackMessage";
import Icon from "../components/Icon";
import Loader from "../components/Loader";
import TaskDetails from "../components/tasks/TaskDetails";
import TaskForm from "../components/tasks/TaskForm";
import { getApiError } from "../services/api.ts";
import { createTask, listTasks, updateTask } from "../services/taskService.ts";

const DAY_MS = 24 * 60 * 60 * 1000;
const weekdayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfWeek(date) {
  const start = startOfDay(date);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function calendarRange(anchor, view) {
  if (view === "day") {
    const start = startOfDay(anchor);
    return { start, end: new Date(start.getTime() + DAY_MS - 1) };
  }
  if (view === "week") {
    const start = startOfWeek(anchor);
    return { start, end: new Date(start.getTime() + 7 * DAY_MS - 1) };
  }
  const start = startOfWeek(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  const endOfMonth = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  const end = startOfWeek(endOfMonth);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function calendarDays(range: { start: Date; end: Date }, view: string) {
  const count = view === "day" ? 1 : view === "week" ? 7 : Math.round((startOfDay(range.end).getTime() - range.start.getTime()) / DAY_MS) + 1;
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(range.start);
    date.setDate(date.getDate() + index);
    return date;
  });
}

function formatMonth(date) {
  return new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(date);
}

function formatRange(start, end, view) {
  if (view === "day") return new Intl.DateTimeFormat(undefined, { dateStyle: "full" }).format(start);
  if (view === "month") return formatMonth(start);
  return `${start.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${end.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`;
}

function isSameDay(left, right) {
  return left.getFullYear() === right.getFullYear()
    && left.getMonth() === right.getMonth()
    && left.getDate() === right.getDate();
}

function taskOnDay(task, day) {
  const start = new Date(task.startDate);
  const end = task.dueDate ? new Date(task.dueDate) : start;
  const dayStart = startOfDay(day);
  const dayEnd = new Date(dayStart.getTime() + DAY_MS - 1);
  return start <= dayEnd && end >= dayStart;
}

export default function TaskCalendarPage({ page }) {
  const { user } = useAuth();
  const [view, setView] = useState("month");
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));
  const [selectedDay, setSelectedDay] = useState(() => startOfDay(new Date()));
  const [tasks, setTasks] = useState([]);
  const [total, setTotal] = useState(0);
  const [canAssign, setCanAssign] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const range = useMemo(() => calendarRange(anchor, view), [anchor, view]);
  const days = useMemo(() => calendarDays(range, view), [range, view]);
  const from = range.start.toISOString();
  const to = range.end.toISOString();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    listTasks({ from, to, page: 1, limit: 100, sortBy: "startDate", sortOrder: "asc" })
      .then((result) => {
        if (!active) return;
        setTasks(result.tasks);
        setTotal(result.pagination.total);
        setCanAssign(result.capabilities.canAssign);
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [from, to, refreshVersion]);

  function movePeriod(delta) {
    const next = new Date(anchor);
    if (view === "day") next.setDate(next.getDate() + delta);
    else if (view === "week") next.setDate(next.getDate() + 7 * delta);
    else next.setMonth(next.getMonth() + delta, 1);
    setAnchor(next);
  }

  function today() {
    const current = startOfDay(new Date());
    setAnchor(current);
    setSelectedDay(current);
  }

  async function saveTask(values) {
    if (form.task) await updateTask(form.task._id, values);
    else await createTask(values);
    setForm(null);
    setRefreshVersion((version) => version + 1);
  }

  const heading = formatRange(range.start, range.end, view);
  const taskCountNote = total > tasks.length
    ? `Showing ${tasks.length} of ${total} tasks. Use task search for the full list.`
    : `${total} task${total === 1 ? "" : "s"} in this range`;

  return (
    <div className="space-y-6">
      <PageHeader
        actions={<button type="button" className="primary-button" onClick={() => setForm({ task: null, start: selectedDay })}><Icon className="h-4 w-4" name="plus" />New task</button>}
        description="Review scheduled tasks by day, week, or month. Calendar data follows your assigned task permissions."
        eyebrow="Task schedule"
        title={page.label}
      />

      <section className="surface-card p-4 sm:p-5" aria-label="Calendar controls">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
              <button type="button" className="grid h-11 w-11 place-items-center text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500" aria-label="Previous period" onClick={() => movePeriod(-1)}>
                <Icon className="h-4 w-4 rotate-180" name="arrow" />
              </button>
              <button type="button" className="border-x border-slate-200 px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500" onClick={today}>Today</button>
              <button type="button" className="grid h-11 w-11 place-items-center text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500" aria-label="Next period" onClick={() => movePeriod(1)}>
                <Icon className="h-4 w-4" name="arrow" />
              </button>
            </div>
            <h2 className="ml-1 text-base font-semibold tracking-tight text-slate-900 sm:text-lg">{heading}</h2>
          </div>
          <div className="inline-flex rounded-lg bg-slate-100 p-1" role="group" aria-label="Calendar view">
            {["day", "week", "month"].map((item) => (
              <button key={item} type="button" aria-pressed={view === item} className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${view === item ? "bg-white text-brand-700 shadow-sm" : "text-slate-600 hover:text-slate-900"}`} onClick={() => setView(item)}>
                {item}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">{loading ? "Loading schedule…" : taskCountNote}</p>
        {total > tasks.length && (
          <div className="mt-3">
            <Alert variant="warning">This calendar is capped at 100 tasks per view. Narrow to a day or week to see a smaller result set.</Alert>
          </div>
        )}
        {error && <div className="mt-3"><FeedbackMessage>{error}</FeedbackMessage></div>}
      </section>

      <section aria-busy={loading} className="surface-card overflow-hidden p-3 sm:p-5" aria-label={`${view} task calendar`}>
        {loading ? <Loader label="Loading calendar…" /> : days.length ? (
          <div className="overflow-x-auto">
            <div className={view === "day" ? "w-full" : "min-w-[700px]"}>
              {view !== "day" && (
                <div className="grid grid-cols-7 border-b border-slate-200 pb-2">
                  {weekdayNames.map((name) => <p key={name} className="px-2 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">{name}</p>)}
                </div>
              )}
              <div className={view === "day" ? "grid grid-cols-1" : "grid grid-cols-7"}>
                {days.map((day) => {
                  const dayTasks = tasks.filter((task) => taskOnDay(task, day));
                  const isToday = isSameDay(day, new Date());
                  return (
                    <section key={day.toISOString()} aria-label={day.toLocaleDateString()} className={`min-h-36 border-b border-r border-slate-100 p-2 ${view === "day" ? "min-h-64" : ""} ${view === "month" && day.getMonth() !== anchor.getMonth() ? "bg-slate-50/70" : "bg-white"}`}>
                      <button type="button" className={`mb-2 grid h-8 w-8 place-items-center rounded-full text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${isSameDay(day, selectedDay) ? "bg-brand-600 font-semibold text-white" : isToday ? "bg-brand-50 font-semibold text-brand-700 hover:bg-brand-100" : "text-slate-700 hover:bg-slate-100"}`} onClick={() => setSelectedDay(day)} aria-label={`Select ${day.toLocaleDateString()}`}>
                        {day.getDate()}
                      </button>
                      <div className="space-y-1">
                        {dayTasks.slice(0, view === "day" ? 50 : 4).map((task) => (
                          <button key={task._id} type="button" className="block w-full truncate rounded-md border border-slate-200 bg-white px-2 py-1 text-left text-xs text-slate-700 shadow-sm transition-colors hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => setSelectedTask(task)}>
                            <span className="flex items-center gap-1.5">
                              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${task.status === "completed" ? "bg-emerald-600" : task.status === "overdue" ? "bg-red-600" : task.priority === "urgent" || task.priority === "high" ? "bg-amber-500" : "bg-brand-500"}`} />
                              <span className="truncate">{task.title}</span>
                            </span>
                          </button>
                        ))}
                        {dayTasks.length > (view === "day" ? 50 : 4) && <p className="px-1 text-xs text-slate-500">+{dayTasks.length - (view === "day" ? 50 : 4)} more</p>}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          </div>
        ) : <EmptyState title="No calendar days" description="Choose a day, week, or month to see the schedule." icon="calendar" />}
      </section>

      {!loading && total === 0 && !error && (
        <EmptyState
          action={<button type="button" className="primary-button" onClick={() => setForm({ task: null, start: selectedDay })}><Icon className="h-4 w-4" name="plus" />Create task</button>}
          description="Create a task with a start date or due date to see it on this calendar."
          icon="tasks"
          title="No tasks scheduled"
        />
      )}

      {form && <TaskForm user={user} canAssign={canAssign} task={form.task} initialStart={form.start} onClose={() => setForm(null)} onSave={saveTask} />}
      {selectedTask && (
        <TaskDetails
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onEdit={(task) => {
            setSelectedTask(null);
            setForm({ task });
          }}
        />
      )}
      {!canAssign && <p className="sr-only">Task assignment is restricted to your role and department; tasks are assigned to your account.</p>}
    </div>
  );
}
