import type { TextareaHTMLAttributes } from "react";

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
}

export default function TextAreaField({
  id,
  label,
  required = false,
  hint,
  error,
  className = "",
  ...textareaProps
}: TextAreaFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={className}>
      <label className="field-label" htmlFor={id}>
        {label}{required && <span className="ml-1 text-red-600" aria-hidden="true">*</span>}
      </label>
      <textarea
        {...textareaProps}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        aria-invalid={Boolean(error)}
        className={`form-input min-h-32 resize-y ${error ? "border-red-400 focus:border-red-500 focus:ring-red-50" : ""}`.trim()}
        id={id}
        required={required}
      />
      {hint && <p className="mt-1.5 text-xs text-slate-500" id={hintId}>{hint}</p>}
      {error && <p className="mt-1.5 text-xs font-medium text-red-700" id={errorId}>{error}</p>}
    </div>
  );
}
