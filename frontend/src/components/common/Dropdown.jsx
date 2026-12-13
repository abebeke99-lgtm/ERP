import { useEffect, useId, useRef, useState } from "react";

export default function Dropdown({
  label,
  trigger,
  children,
  triggerClassName = "",
  panelClassName = "",
  align = "right"
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const panelId = useId();
  const alignment = align === "left" ? "left-0" : "right-0";

  useEffect(() => {
    if (!open) return undefined;

    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        aria-controls={panelId}
        aria-expanded={open}
        aria-label={label}
        className={triggerClassName}
        onClick={() => setOpen((value) => !value)}
        ref={triggerRef}
        type="button"
      >
        {trigger}
      </button>
      {open && (
        <div
          className={`absolute ${alignment} top-12 z-30 rounded-xl border border-slate-200 bg-white p-3 shadow-xl ring-1 ring-slate-900/5 ${panelClassName}`.trim()}
          id={panelId}
          onClick={(event) => {
            if (event.target.closest("a, button")) setOpen(false);
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
