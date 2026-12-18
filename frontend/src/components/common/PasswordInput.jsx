import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordInput({ id, className = "", ...inputProps }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative mt-1.5">
      <input
        {...inputProps}
        className={`form-input !mt-0 !pr-11 ${className}`.trim()}
        id={id}
        type={visible ? "text" : "password"}
      />
      <button
        aria-controls={id}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        onClick={() => setVisible((current) => !current)}
        type="button"
      >
        {visible
          ? <EyeOff aria-hidden="true" size={18} strokeWidth={2} />
          : <Eye aria-hidden="true" size={18} strokeWidth={2} />}
      </button>
    </div>
  );
}
