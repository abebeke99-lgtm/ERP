import type { ReactNode } from "react";
import Icon from "../Icon";

interface AlertProps {
  children: ReactNode;
  variant?: "info" | "success" | "warning" | "error";
  title?: ReactNode;
  className?: string;
}

const variants = {
  info: {
    box: "border-brand-200 bg-brand-50 text-brand-900",
    icon: "text-brand-600",
    name: "file"
  },
  success: {
    box: "border-emerald-200 bg-emerald-50 text-emerald-900",
    icon: "text-emerald-600",
    name: "completed"
  },
  warning: {
    box: "border-amber-200 bg-amber-50 text-amber-900",
    icon: "text-amber-600",
    name: "alerts"
  },
  error: {
    box: "border-red-200 bg-red-50 text-red-900",
    icon: "text-red-600",
    name: "alerts"
  }
};

export default function Alert({ children, variant = "error", title, className = "" }: AlertProps) {
  const style = variants[variant] || variants.error;
  const role = variant === "error" || variant === "warning" ? "alert" : "status";

  return (
    <div className={`flex items-start gap-3 rounded-lg border p-3.5 text-sm ${style.box} ${className}`.trim()} role={role}>
      <Icon name={style.name} className={`mt-0.5 h-4 w-4 shrink-0 ${style.icon}`} />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? "mt-0.5 leading-6" : "leading-6"}>{children}</div>
      </div>
    </div>
  );
}
