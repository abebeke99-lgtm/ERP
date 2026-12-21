import { useMemo, useState } from "react";
import Pagination from "./common/Pagination.jsx";
import SearchBar from "./common/SearchBar.jsx";
import EmptyState from "./common/EmptyState.jsx";

export default function DataTable({
  columns,
  rows,
  emptyMessage = "No records to display.",
  pageSize = 10,
  searchable = true
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const filteredRows = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row) => columns.some(({ key }) => {
      const value = row[key];
      return (typeof value === "string" || typeof value === "number") && String(value).toLowerCase().includes(term);
    }));
  }, [columns, query, rows]);

  if (rows.length === 0) {
    return <EmptyState description={emptyMessage} title="No records" />;
  }

  const rowsPerPage = Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 10;
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / rowsPerPage));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  return (
    <div className="space-y-4">
      {searchable && (
        <SearchBar
          className="max-w-sm"
          label="Search table records"
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="Search records…"
          value={query}
        />
      )}
      {filteredRows.length === 0 ? (
        <EmptyState description="Try a different search term." title="No matching records" icon="search" />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {columns.map((column) => <th key={column.key} scope="col" className="table-th">{column.label}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {pageRows.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-brand-50/40">
                    {columns.map((column) => (
                      <td key={column.key} className="table-td">
                        {row[column.key]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination currentPage={currentPage} onPageChange={setPage} totalPages={totalPages} />
        </>
      )}
    </div>
  );
}
