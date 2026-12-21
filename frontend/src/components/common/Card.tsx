import type { ElementType, HTMLAttributes, ReactNode } from "react";
import Icon from "../Icon";

interface CardProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  as?: ElementType;
  title?: ReactNode;
  description?: ReactNode;
  icon?: string;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  headerClassName?: string;
  bodyClassName?: string;
}

export default function Card({
  as: Tag = "section",
  title,
  description,
  icon,
  actions,
  children,
  className = "",
  headerClassName = "",
  bodyClassName = "p-5 sm:p-6",
  ...props
}: CardProps) {
  const hasHeader = title || actions;

  return (
    <Tag className={`surface-card ${className}`.trim()} {...props}>
      {hasHeader && (
        <div className={`flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6 ${headerClassName}`.trim()}>
          <div className="flex min-w-0 items-center gap-2.5">
            {icon && (
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                <Icon name={icon} className="h-[18px] w-[18px]" />
              </span>
            )}
            <div className="min-w-0">
              {title && <h2 className="truncate text-sm font-semibold text-slate-900">{title}</h2>}
              {description && <p className="mt-0.5 text-xs leading-5 text-slate-500">{description}</p>}
            </div>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children && <div className={bodyClassName}>{children}</div>}
    </Tag>
  );
}
