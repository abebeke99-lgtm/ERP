export default function Loader({ label = "Loading...", centered = false, className = "" }) {
  return (
    <div
      className={`flex items-center gap-3 py-8 text-sm text-slate-500 ${centered ? "justify-center" : ""} ${className}`.trim()}
      role="status"
      aria-live="polite"
    >
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-brand-500" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
