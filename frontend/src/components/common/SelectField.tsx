import type { ReactNode, SelectHTMLAttributes } from "react";

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children?: ReactNode;
}

export default function SelectField({
  id,
  label,
  required = false,
  hint,
  error,
  children,
  className = "",
  ...selectProps
}: SelectFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={className}>
      <label className="field-label" htmlFor={id}>
        {label}{required && <span className="ml-1 text-red-600" aria-hidden="true">*</span>}
      </label>
      <select
        {...selectProps}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        aria-invalid={Boolean(error)}
        className={`form-input ${error ? "border-red-400 focus:border-red-500 focus:ring-red-50" : ""}`.trim()}
        id={id}
        required={required}
      >
        {children}
      </select>
      {hint && <p className="mt-1.5 text-xs text-slate-500" id={hintId}>{hint}</p>}
      {error && <p className="mt-1.5 text-xs font-medium text-red-700" id={errorId}>{error}</p>}
    </div>
  );
}
