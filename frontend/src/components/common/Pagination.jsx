import Icon from "../Icon.jsx";

function pageWindow(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set([1, total, current, current - 1, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((page) => pages.add(page));
  if (current >= total - 2) [total - 1, total - 2, total - 3].forEach((page) => pages.add(page));
  return [...pages].filter((page) => page >= 1 && page <= total).sort((left, right) => left - right);
}

export default function Pagination({ currentPage, totalPages, onPageChange, className = "" }) {
  if (totalPages <= 1) return null;

  const pages = pageWindow(currentPage, totalPages);
  const previousDisabled = currentPage <= 1;
  const nextDisabled = currentPage >= totalPages;
  const buttonBase = "grid h-9 min-w-9 place-items-center rounded-lg border px-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <nav aria-label="Pagination" className={`flex flex-col items-center justify-between gap-3 sm:flex-row ${className}`.trim()}>
      <p aria-live="polite" className="text-sm text-slate-600">
        Page <span className="font-semibold text-slate-900">{currentPage}</span> of {totalPages}
      </p>
      <div className="flex items-center gap-1">
        <button
          aria-label="Previous page"
          className={`${buttonBase} border-slate-300 bg-white text-slate-600 hover:bg-slate-50`}
          disabled={previousDisabled}
          onClick={() => onPageChange(currentPage - 1)}
          type="button"
        >
          <Icon className="h-4 w-4 rotate-180" name="arrow" />
        </button>
        {pages.map((page, index) => {
          const previous = pages[index - 1];
          const gap = previous && page - previous > 1;
          return (
            <span className="flex items-center gap-1" key={page}>
              {gap && <span className="px-1 text-sm text-slate-400" aria-hidden="true">…</span>}
              <button
                aria-current={page === currentPage ? "page" : undefined}
                aria-label={`Page ${page}`}
                className={`${buttonBase} ${page === currentPage ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"}`}
                onClick={() => onPageChange(page)}
                type="button"
              >
                {page}
              </button>
            </span>
          );
        })}
        <button
          aria-label="Next page"
          className={`${buttonBase} border-slate-300 bg-white text-slate-600 hover:bg-slate-50`}
          disabled={nextDisabled}
          onClick={() => onPageChange(currentPage + 1)}
          type="button"
        >
          <Icon className="h-4 w-4" name="arrow" />
        </button>
      </div>
    </nav>
  );
}
