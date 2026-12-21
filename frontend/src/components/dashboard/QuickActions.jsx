import { Link } from "react-router-dom";
import Icon from "../Icon.jsx";

export default function QuickActions({ tasksPath, calendarPath, notificationsPath, onCreateTask }) {
  const actions = [
    { label: "Create task", icon: "plus", onClick: onCreateTask },
    { label: "Open my tasks", icon: "tasks", to: tasksPath },
    { label: "Task calendar", icon: "calendar", to: calendarPath },
    { label: "Notifications", icon: "notifications", to: notificationsPath }
  ];

  return (
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {actions.map((action) => {
        const className = "flex min-h-12 items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed";
        const contents = <><span className="grid h-7 w-7 place-items-center rounded-md bg-brand-50 text-brand-600"><Icon name={action.icon} className="h-4 w-4" /></span><span>{action.label}</span></>;
        return action.to ? (
          <Link className={className} key={action.label} to={action.to}>{contents}</Link>
        ) : (
          <button className={className} key={action.label} onClick={action.onClick} type="button">{contents}</button>
        );
      })}
    </div>
  );
}
