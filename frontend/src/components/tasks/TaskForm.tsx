import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { listTaskAssignees } from "../../services/taskService.ts";
import { getApiError } from "../../services/api.ts";
import Alert from "../common/Alert";
import Icon from "../Icon";

interface TaskFormValues {
  title: string;
  description: string;
  priority: "low" | "medium" | "high" | "urgent";
  category: string;
  startDate: string;
  dueDate: string;
  reminderAt: string;
  assignedTo: string;
}

const taskSchema = z.object({
  title: z.string().trim().min(1, "Enter a task title."),
  description: z.string().trim(),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  category: z.string().trim(),
  startDate: z.string().min(1, "Select a start date and time."),
  dueDate: z.string(),
  reminderAt: z.string(),
  assignedTo: z.string()
});

function toLocalDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

function toIsoDate(value) {
  return value ? new Date(value).toISOString() : null;
}

function assigneeId(task) {
  return task?.assignedTo?._id || task?.assignedTo || "";
}

interface TaskFormProps {
  user: { id?: string } | null;
  canAssign: boolean;
  task?: {
    title?: string;
    description?: string;
    priority?: "low" | "medium" | "high" | "urgent";
    category?: string;
    startDate?: string;
    dueDate?: string;
    reminderAt?: string;
    assignedTo?: { _id?: string } | string;
  } | null;
  initialStart?: Date | string;
  onClose: () => void;
  onSave: (values: Record<string, unknown>) => Promise<void>;
}

export default function TaskForm({ user, canAssign, task, initialStart, onClose, onSave }: TaskFormProps) {
  const { register, handleSubmit, watch } = useForm<TaskFormValues>({
    defaultValues: {
    title: task?.title || "",
    description: task?.description || "",
    priority: task?.priority || "medium",
    category: task?.category || "general",
    startDate: toLocalDateTime(task?.startDate || initialStart || new Date()),
    dueDate: toLocalDateTime(task?.dueDate || ""),
    reminderAt: toLocalDateTime(task?.reminderAt || ""),
    assignedTo: assigneeId(task) || user?.id || ""
    }
  });
  const [assignees, setAssignees] = useState([]);
  const [assigneesLoading, setAssigneesLoading] = useState(false);
  const [assigneesError, setAssigneesError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!canAssign) return undefined;
    let active = true;
    setAssigneesLoading(true);
    listTaskAssignees()
      .then((users) => {
        if (active) setAssignees(users);
      })
      .catch((requestError) => {
        if (active) setAssigneesError(getApiError(requestError));
      })
      .finally(() => {
        if (active) setAssigneesLoading(false);
      });
    return () => { active = false; };
  }, [canAssign]);

  async function submit(values: TaskFormValues) {
    const parsed = taskSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Check the task fields.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const payload: {
        title: string;
        description: string;
        priority: "low" | "medium" | "high" | "urgent";
        category: string;
        startDate: string;
        dueDate: string;
        reminderAt: string;
        assignedTo?: string;
      } = {
        title: parsed.data.title,
        description: parsed.data.description,
        priority: parsed.data.priority,
        category: parsed.data.category,
        startDate: toIsoDate(parsed.data.startDate),
        dueDate: toIsoDate(parsed.data.dueDate),
        reminderAt: toIsoDate(parsed.data.reminderAt)
      };
      if (canAssign) payload.assignedTo = parsed.data.assignedTo;
      await onSave(payload);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm" role="presentation">
      <section aria-labelledby="task-form-title" aria-modal="true" className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl" role="dialog">
        <div aria-hidden="true" className="h-1.5 w-full bg-gradient-to-r from-brand-500 via-brand-600 to-brand-700" />
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">Task management</p>
            <h2 id="task-form-title" className="mt-1 text-xl font-bold tracking-tight text-slate-900">{task ? "Edit task" : "Create task"}</h2>
          </div>
          <button type="button" className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800" onClick={onClose} disabled={saving} aria-label="Close task form">
            <Icon className="h-4 w-4" name="close" />
          </button>
        </div>
        <div className="max-h-[calc(100dvh-8rem)] overflow-y-auto px-5 py-5 sm:px-7">
          {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}
          {assigneesError && <div className="mb-4"><Alert variant="warning">{assigneesError}</Alert></div>}

          <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit(submit)}>
            <label className="field-label sm:col-span-2">
              Task title<span className="ml-1 text-red-600" aria-hidden="true">*</span>
              <input autoFocus className="form-input" maxLength={160} required {...register("title")} />
            </label>
            <label className="field-label sm:col-span-2">
              Description
              <textarea className="form-input min-h-24 resize-y" maxLength={2000} rows={3} {...register("description")} />
            </label>
            <label className="field-label">
              Priority
              <select className="form-input" {...register("priority")}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>
            <label className="field-label">
              Category
              <input className="form-input" maxLength={80} {...register("category")} />
            </label>
            <label className="field-label">
              Start date and time<span className="ml-1 text-red-600" aria-hidden="true">*</span>
              <input className="form-input" required type="datetime-local" {...register("startDate")} />
            </label>
            <label className="field-label">
              Due date and time
              <input className="form-input" min={watch("startDate")} type="datetime-local" {...register("dueDate")} />
            </label>
            <label className="field-label">
              Reminder
              <input className="form-input" max={watch("dueDate") || undefined} type="datetime-local" {...register("reminderAt")} />
            </label>
            {canAssign ? (
              <label className="field-label">
                Assign to
                <select className="form-input" required {...register("assignedTo")} disabled={assigneesLoading || Boolean(assigneesError)}>
                  <option value="">Select an active user</option>
                  {assignees.map((assignee) => (
                    <option key={assignee.id} value={assignee.id}>
                      {[assignee.firstName, assignee.lastName].filter(Boolean).join(" ") || assignee.username || assignee.email}
                    </option>
                  ))}
                </select>
                {assigneesLoading && <span className="mt-1.5 block text-xs font-normal text-slate-500">Loading authorized assignees…</span>}
              </label>
            ) : (
              <p className="self-end rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                This task will be assigned to your account. Task assignments are restricted by your role and department.
              </p>
            )}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2">
              <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Cancel</button>
              <button type="submit" className="primary-button" disabled={saving || assigneesLoading || Boolean(assigneesError)}>
                {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
                {saving ? "Saving…" : task ? "Save changes" : "Create task"}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
