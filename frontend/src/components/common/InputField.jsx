import PasswordInput from "./PasswordInput.jsx";

export default function InputField({
  id,
  label,
  required = false,
  hint,
  error,
  className = "",
  ...inputProps
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const inputClassName = `form-input ${error ? "border-red-400 focus:border-red-500 focus:ring-red-50" : ""}`.trim();

  return (
    <div className={className}>
      <label className="field-label" htmlFor={id}>
        {label}{required && <span className="ml-1 text-red-600" aria-hidden="true">*</span>}
      </label>
      {inputProps.type === "password" ? (
        <PasswordInput
          {...inputProps}
          aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
          aria-invalid={Boolean(error)}
          className={error ? "border-red-400 focus:border-red-500 focus:ring-red-50" : ""}
          id={id}
          required={required}
        />
      ) : (
        <input
          {...inputProps}
          aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
          aria-invalid={Boolean(error)}
          className={inputClassName}
          id={id}
          required={required}
        />
      )}
      {hint && <p className="mt-1.5 text-xs text-slate-500" id={hintId}>{hint}</p>}
      {error && <p className="mt-1.5 text-xs font-medium text-red-700" id={errorId}>{error}</p>}
    </div>
  );
}
