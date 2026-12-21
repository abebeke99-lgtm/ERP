import { useId } from "react";
import Icon from "../Icon.jsx";

export default function SearchBar({
  id,
  label = "Search",
  value,
  onChange,
  placeholder = "Search…",
  className = "",
  ...inputProps
}) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className="relative w-full">
      <label className="sr-only" htmlFor={inputId}>{label}</label>
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
        <Icon name="search" className="h-4 w-4" />
      </span>
      <input
        {...inputProps}
        className={`form-input !mt-0 !pl-9 ${className}`.trim()}
        id={inputId}
        onChange={onChange}
        placeholder={placeholder}
        type="search"
        value={value}
      />
    </div>
  );
}
