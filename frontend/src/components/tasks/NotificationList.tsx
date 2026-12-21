function dateLabel(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
}

interface NotificationListProps {
  notifications: any[];
  onRead: (notification: any) => void | Promise<void>;
  onOpen: (notification: any) => void;
  emptyMessage?: string;
}

export default function NotificationList({ notifications, onRead, onOpen, emptyMessage }: NotificationListProps) {
  if (!notifications.length) {
    return <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-4 text-sm text-slate-500">{emptyMessage || "You have no notifications."}</p>;
  }

  return (
    <ul className="divide-y divide-slate-100">
      {notifications.map((notification) => (
        <li key={notification._id} className={`flex items-start gap-3 px-3 py-3 transition-colors ${notification.readAt ? "hover:bg-slate-50" : "bg-brand-50/60 hover:bg-brand-50"}`}>
          <span aria-hidden="true" className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${notification.readAt ? "bg-slate-300" : "bg-brand-500 ring-4 ring-brand-100"}`} />
          <div className="min-w-0 flex-1">
            <button type="button" className="block rounded text-left text-sm font-semibold text-slate-800 transition-colors hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => onOpen(notification)}>
              {notification.title}
            </button>
            <p className="mt-1 break-words text-sm leading-5 text-slate-600">{notification.message}</p>
            <p className="mt-1 text-xs text-slate-500">{dateLabel(notification.createdAt)}</p>
          </div>
          {!notification.readAt && (
            <button type="button" className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => onRead(notification)}>
              Mark read
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
