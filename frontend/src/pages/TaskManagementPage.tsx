import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Alert from "../components/common/Alert";
import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import PageHeader from "../components/common/PageHeader";
import Pagination from "../components/common/Pagination";
import StatsCard from "../components/StatsCard";
import FeedbackMessage from "../components/FeedbackMessage";
import Icon from "../components/Icon";
import Loader from "../components/Loader";
import TaskDetails from "../components/tasks/TaskDetails";
import TaskForm from "../components/tasks/TaskForm";
import TaskTable from "../components/tasks/TaskTable";
import { useAuth } from "../context/AuthContext";
import { getApiError } from "../services/api.ts";
import type { TaskListParams } from "../services/taskService.ts";
import {
  createTask,
  deleteTask,
  getTask,
  getTaskSummary,
  listTasks,
  updateTask,
  updateTaskStatus
} from "../services/taskService.ts";

const PAGE_SIZE = 10;

function summaryValue(value, loading) {
  return loading ? "…" : Number.isFinite(value) ? String(value) : "—";
}

export default function TaskManagementPage({ page }) {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, pages: 0, total: 0 });
  const [canAssign, setCanAssign] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [priority, setPriority] = useState(searchParams.get("priority") || "");
  const [status, setStatus] = useState(searchParams.get("status") || (page.pageType === "taskCompleted" ? "completed" : ""));
  const [sortBy, setSortBy] = useState("dueDate");
  const [sortOrder, setSortOrder] = useState("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [taskForm, setTaskForm] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [busyTaskId, setBusyTaskId] = useState("");
  const query = searchParams.get("q") || "";
  const urlStatus = searchParams.get("status");
  const urlPriority = searchParams.get("priority");
  const urlQuery = searchParams.get("q") || "";
  const focusedTaskId = searchParams.get("task");
  const dueFilter = page.pageType === "taskDeadlines" ? "upcoming" : "";
  const view = page.taskView === "mine" ? "mine" : undefined;
  const filtersActive = Boolean(searchInput.trim() || priority || (status && page.pageType !== "taskCompleted"));

  useEffect(() => {
    setPriority(urlPriority || "");
    setStatus(urlStatus || (page.pageType === "taskCompleted" ? "completed" : ""));
    setCurrentPage(1);
  }, [page.pageType, urlPriority, urlStatus]);

  useEffect(() => {
    setSearchInput(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    if (!focusedTaskId) return undefined;
    let active = true;
    getTask(focusedTaskId)
      .then((task) => {
        if (active) setSelectedTask(task);
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError));
      })
      .finally(() => {
        if (active) {
          const next = new URLSearchParams(searchParams);
          next.delete("task");
          setSearchParams(next, { replace: true });
        }
      });
    return () => { active = false; };
  }, [focusedTaskId, searchParams, setSearchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    Promise.all([
      listTasks({
        page: currentPage,
        limit: PAGE_SIZE,
        q: query || undefined,
        status: page.pageType === "taskCompleted" ? "completed" : status || undefined,
        priority: priority || undefined,
        due: dueFilter || undefined,
        view,
        sortBy: sortBy as TaskListParams["sortBy"],
        sortOrder: sortOrder as TaskListParams["sortOrder"]
      }),
      getTaskSummary({ view })
    ]).then(([taskResult, taskSummary]) => {
      if (!active) return;
      setTasks(taskResult.tasks);
      setPagination(taskResult.pagination);
      setCanAssign(taskResult.capabilities.canAssign);
      setSummary(taskSummary);
    }).catch((requestError) => {
      if (active) setError(getApiError(requestError));
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => { active = false; };
  }, [currentPage, dueFilter, page.pageType, page.taskView, priority, query, refreshVersion, sortBy, sortOrder, status, view]);

  function applySearch(event) {
    event.preventDefault();
    setCurrentPage(1);
    const next = new URLSearchParams(searchParams);
    if (searchInput.trim()) next.set("q", searchInput.trim());
    else next.delete("q");
    if (priority) next.set("priority", priority);
    else next.delete("priority");
    if (page.pageType === "taskCompleted") next.set("status", "completed");
    else if (status) next.set("status", status);
    else next.delete("status");
    setSearchParams(next, { replace: true });
  }

  function resetFilters() {
    setSearchInput("");
    setPriority("");
    setStatus(page.pageType === "taskCompleted" ? "completed" : "");
    setSortBy("dueDate");
    setSortOrder("asc");
    setCurrentPage(1);
    const next = new URLSearchParams(searchParams);
    next.delete("q");
    next.delete("priority");
    if (page.pageType === "taskCompleted") next.set("status", "completed");
    else next.delete("status");
    setSearchParams(next, { replace: true });
  }

  async function saveTask(values) {
    if (taskForm.task) await updateTask(taskForm.task._id, values);
    else await createTask(values);
    setTaskForm(null);
    setSelectedTask(null);
    setNotice(taskForm.task ? "Task updated." : "Task created.");
    setRefreshVersion((version) => version + 1);
  }

  async function changeStatus(task, nextStatus) {
    setBusyTaskId(task._id);
    setError("");
    try {
      await updateTaskStatus(task._id, nextStatus);
      setNotice("Task status updated.");
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusyTaskId("");
    }
  }

  async function removeTask(task) {
    if (!window.confirm(`Delete “${task.title}”? This cannot be undone.`)) return;
    setBusyTaskId(task._id);
    setError("");
    try {
      await deleteTask(task._id);
      setNotice("Task deleted.");
      setSelectedTask(null);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusyTaskId("");
    }
  }

  const summaryCards = [
    { label: "Total Tasks", value: summary?.total, icon: "tasks" },
    { label: "Pending Tasks", value: summary?.pending, icon: "requests" },
    { label: "In Progress Tasks", value: summary?.inProgress, icon: "tracking" },
    { label: "Completed Tasks", value: summary?.completed, icon: "completed" },
    { label: "Overdue Tasks", value: summary?.overdue, icon: "alerts" }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        actions={<Button onClick={() => setTaskForm({ task: null })} type="button"><Icon className="h-4 w-4" name="plus" />New task</Button>}
        description="Create and organize your authorized tasks. Assignment and visibility are enforced by the backend."
        eyebrow="Task management"
        title={page.label}
      />

      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <FeedbackMessage>{error}</FeedbackMessage>}

      <section aria-label="Task summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {summaryCards.map((card) => (
          <StatsCard
            key={card.label}
            label={card.label}
            value={summaryValue(card.value, loading)}
            note={loading ? "Loading" : "Based on tasks you can access"}
            icon={card.icon}
          />
        ))}
      </section>

      <section className="surface-card p-4 sm:p-5" aria-labelledby="task-filters-title">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="task-filters-title" className="text-lg font-semibold tracking-tight text-slate-900">Filters</h2>
          {filtersActive && <button type="button" className="text-xs font-semibold text-brand-700 hover:text-brand-800 hover:underline" onClick={resetFilters}>Clear all filters</button>}
        </div>
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6" onSubmit={applySearch}>
          <label className="field-label sm:col-span-2">
            Search tasks
            <input className="form-input" maxLength={100} placeholder="Title or description" type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
          </label>
          <label className="field-label">
            Status
            <select className="form-input" value={page.pageType === "taskCompleted" ? "completed" : status} disabled={page.pageType === "taskCompleted"} onChange={(event) => { setStatus(event.target.value); setCurrentPage(1); }}>
              {page.pageType === "taskCompleted" ? <option value="completed">Completed</option> : (
                <>
                  <option value="">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="overdue">Overdue</option>
                </>
              )}
            </select>
          </label>
          <label className="field-label">
            Priority
            <select className="form-input" value={priority} onChange={(event) => { setPriority(event.target.value); setCurrentPage(1); }}>
              <option value="">All priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </label>
          <label className="field-label">
            Sort by
            <select className="form-input" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="dueDate">Due date</option>
              <option value="priority">Priority</option>
              <option value="status">Status</option>
              <option value="createdAt">Created date</option>
              <option value="updatedAt">Updated date</option>
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button type="submit" className="primary-button flex-1">Search</button>
            <button type="button" className="secondary-button" onClick={resetFilters}>Reset</button>
          </div>
        </form>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-500">{loading ? "Loading tasks…" : `${pagination.total} authorized task${pagination.total === 1 ? "" : "s"}`}</p>
          <button type="button" className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900" onClick={() => setSortOrder((order) => order === "asc" ? "desc" : "asc")}>
            <Icon className={sortOrder === "asc" ? "h-3.5 w-3.5" : "h-3.5 w-3.5 rotate-180"} name="arrow" />
            Sort {sortOrder === "asc" ? "ascending" : "descending"}
          </button>
        </div>
      </section>

      <section aria-busy={loading} className="surface-card p-4 sm:p-5" aria-labelledby="task-list-title">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="task-list-title" className="text-lg font-semibold tracking-tight text-slate-900">Tasks</h2>
            <p className="mt-1 text-sm text-slate-500">{loading ? "Loading tasks…" : `Page ${pagination.page || 1}${pagination.pages ? ` of ${pagination.pages}` : ""}`}</p>
          </div>
          {canAssign && <span className="text-xs font-medium text-brand-700">Task assignment enabled for your authorized scope</span>}
        </div>

        {loading ? <Loader label="Loading tasks…" /> : tasks.length === 0 ? (
          <EmptyState
            action={filtersActive
              ? <button type="button" className="secondary-button" onClick={resetFilters}>Clear filters</button>
              : <Button onClick={() => setTaskForm({ task: null })} type="button"><Icon className="h-4 w-4" name="plus" />Create task</Button>}
            description={filtersActive ? "No tasks match the current search and filters. Try adjusting them." : "Create your first task to start tracking work in your authorized scope."}
            icon="tasks"
            title={filtersActive ? "No matching tasks" : "No tasks yet"}
          />
        ) : (
          <>
            <TaskTable
              tasks={tasks}
              busyTaskId={busyTaskId}
              onDelete={removeTask}
              onDetails={setSelectedTask}
              onEdit={(task) => setTaskForm({ task })}
              onStatusChange={changeStatus}
            />
            <Pagination
              className="mt-4 border-t border-slate-100 pt-4"
              currentPage={currentPage}
              onPageChange={setCurrentPage}
              totalPages={pagination.pages}
            />
          </>
        )}
      </section>

      {taskForm && <TaskForm user={user} canAssign={canAssign} task={taskForm.task} initialStart={new Date()} onClose={() => setTaskForm(null)} onSave={saveTask} />}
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
    </div>
  );
}
