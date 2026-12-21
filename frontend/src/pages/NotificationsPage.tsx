import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getRoleMenu } from "../config/menuConfig.js";
import { useAuth } from "../context/AuthContext";
import Alert from "../components/common/Alert";
import EmptyState from "../components/common/EmptyState";
import PageHeader from "../components/common/PageHeader";
import Pagination from "../components/common/Pagination";
import FeedbackMessage from "../components/FeedbackMessage";
import Loader from "../components/Loader";
import NotificationList from "../components/tasks/NotificationList";
import { getApiError } from "../services/api.ts";
import { listNotifications, markAllNotificationsRead, markNotificationRead } from "../services/taskService.ts";

export default function NotificationsPage({ page }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const taskPage = getRoleMenu(user)?.pages.find((item) => item.label === "My Tasks");
  const [notifications, setNotifications] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 0 });
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    listNotifications({ page: pagination.page, limit: 20 })
      .then((result) => {
        if (!active) return;
        setNotifications(result.notifications);
        setPagination(result.pagination);
        setUnreadCount(result.unreadCount);
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [pagination.page]);

  async function markRead(notification) {
    try {
      const updated = await markNotificationRead(notification._id);
      setNotifications((items) => items.map((item) => item._id === updated._id ? updated : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  }

  async function markAllRead() {
    try {
      await markAllNotificationsRead();
      setNotifications((items) => items.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
      setUnreadCount(0);
      setNotice("All notifications marked as read.");
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  }

  function openNotification(notification) {
    if (!notification.readAt) markRead(notification);
    const taskId = notification.sourceTask?._id || notification.sourceTask;
    if (taskPage) navigate(taskId ? `${taskPage.path}?task=${taskId}` : taskPage.path);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        actions={unreadCount > 0 && <button type="button" className="secondary-button" onClick={markAllRead}>Mark all read</button>}
        description="Task assignment and reminder notifications for your account."
        eyebrow="Personal inbox"
        title={page.label}
      />

      {notice && <Alert variant="success">{notice}</Alert>}
      {error && <FeedbackMessage>{error}</FeedbackMessage>}

      {loading ? <Loader label="Loading notifications…" /> : notifications.length ? (
        <section aria-busy={loading} className="surface-card p-3 sm:p-5" aria-label="Notifications">
          <div className="mb-2 flex flex-wrap items-end justify-between gap-2 border-b border-slate-100 px-1 pb-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">Inbox</h2>
              <p className="mt-1 text-sm text-slate-500">{unreadCount} unread · page {pagination.page}{pagination.pages ? ` of ${pagination.pages}` : ""}</p>
            </div>
            {unreadCount > 0 && <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">{unreadCount} new</span>}
          </div>
          <NotificationList notifications={notifications} onRead={markRead} onOpen={openNotification} emptyMessage="You have no notifications." />
          <Pagination
            className="mt-4 border-t border-slate-100 pt-4"
            currentPage={pagination.page}
            onPageChange={(nextPage) => setPagination((current) => ({ ...current, page: nextPage }))}
            totalPages={pagination.pages}
          />
        </section>
      ) : (
        <EmptyState title="You're all caught up" description="Task assignments and reminders will appear here when available." icon="notifications" />
      )}
    </div>
  );
}
