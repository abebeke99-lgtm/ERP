import type { ReactNode } from "react";

interface PageHeaderProps {
  eyebrow?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export default function PageHeader({ actions, className = "" }: PageHeaderProps) {
  if (!actions) return null;

  return (
    <div className={`mb-5 flex flex-wrap items-center justify-end gap-2 ${className}`.trim()}>
      {actions}
    </div>
  );
}
