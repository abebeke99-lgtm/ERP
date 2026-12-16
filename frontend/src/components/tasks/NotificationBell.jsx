import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getRoleMenu } from "../../config/menuConfig.js";
import { getApiError } from "../../services/api.ts";
import { listNotifications, markAllNotificationsRead, markNotificationRead } from "../../services/taskService.ts";
import Icon from "../Icon.jsx";
import NotificationList from "./NotificationList.jsx";

export default function NotificationBell({ user }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const mounted = useRef(false);
  const roleMenu = getRoleMenu(user);
  const taskPage = roleMenu?.pages.find((page) => page.label === "My Tasks");

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const result = await listNotifications({ limit: 6 });
      if (!mounted.current) return;
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
      setError("");
    } catch (requestError) {
      if (mounted.current) setError(getApiError(requestError));
    } finally {
      if (mounted.current && !quiet) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    load(true);
    const interval = window.setInterval(() => load(true), 60_000);
    return () => {
      mounted.current = false;
      window.clearInterval(interval);
    };
  }, [load]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  async function markRead(notification) {
    try {
      const updated = await markNotificationRead(notification._id);
      if (!mounted.current) return;
      setNotifications((items) => items.map((item) => item._id === updated._id ? updated : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (requestError) {
      if (mounted.current) setError(getApiError(requestError));
    }
  }

  async function markAllRead() {
    try {
      await markAllNotificationsRead();
      if (!mounted.current) return;
      setNotifications((items) => items.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
      setUnreadCount(0);
    } catch (requestError) {
      if (mounted.current) setError(getApiError(requestError));
    }
  }

  function openNotification(notification) {
    if (!notification.readAt) markRead(notification);
    setOpen(false);
    const taskId = notification.sourceTask?._id || notification.sourceTask;
    if (taskPage) navigate(taskId ? `${taskPage.path}?task=${taskId}` : taskPage.path);
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
        className="relative grid h-11 w-11 place-items-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100"
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="notifications" className="h-5 w-5" />
        {unreadCount > 0 && <span className="absolute right-1.5 top-1.5 grid min-h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white ring-2 ring-white">{unreadCount > 9 ? "9+" : unreadCount}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-14 z-30 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl ring-1 ring-slate-900/5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">Notifications</p>
              <p className="text-xs text-slate-500">{unreadCount} unread</p>
            </div>
            {unreadCount > 0 && <button type="button" className="text-xs font-semibold text-brand-700 hover:text-brand-800 hover:underline" onClick={markAllRead}>Mark all read</button>}
          </div>
          <div className="max-h-96 overflow-y-auto p-2">
            {loading ? (
              <div className="space-y-2 p-2" role="status" aria-live="polite">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="animate-pulse rounded-lg bg-slate-100 p-3">
                    <div className="h-3 w-2/3 rounded bg-slate-200" />
                    <div className="mt-2 h-2.5 w-full rounded bg-slate-200" />
                  </div>
                ))}
                <span className="sr-only">Loading notifications…</span>
              </div>
            ) : error ? (
              <p className="m-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>
            ) : (
              <NotificationList
                notifications={notifications}
                onRead={markRead}
                onOpen={openNotification}
                emptyMessage="No notifications yet. Task assignment and reminder notifications will appear here."
              />
            )}
          </div>
          {taskPage && <button type="button" className="w-full border-t border-slate-100 px-4 py-3 text-left text-xs font-semibold text-brand-700 hover:bg-slate-50" onClick={() => { setOpen(false); navigate(taskPage.path); }}>View my tasks</button>}
        </div>
      )}
    </div>
  );
}
