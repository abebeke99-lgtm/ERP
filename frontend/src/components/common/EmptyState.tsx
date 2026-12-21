import type { ReactNode } from "react";
import Icon from "../Icon";

interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: string;
  action?: ReactNode;
  className?: string;
}

export default function EmptyState({ title, description, icon = "file", action, className = "" }: EmptyStateProps) {
  return (
    <div className={`rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-5 py-10 text-center ${className}`.trim()}>
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white text-brand-600 shadow-sm ring-1 ring-slate-200">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <h3 className="mt-4 text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-lg text-sm leading-6 text-slate-600">{description}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
