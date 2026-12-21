import { useMemo, useState, type ChangeEvent, type ReactNode } from "react";

export interface DataTableColumn<T extends Record<string, unknown> = Record<string, unknown>> {
  key: string;
  label: ReactNode;
}

interface DataTableProps<T extends Record<string, unknown>> {
  columns: DataTableColumn<T>[];
  rows: T[];
  emptyMessage?: string;
  pageSize?: number;
  searchable?: boolean;
}
import Pagination from "./common/Pagination";
import SearchBar from "./common/SearchBar";
import EmptyState from "./common/EmptyState";

export default function DataTable<T extends Record<string, unknown>>({
  columns,
  rows,
  emptyMessage = "No records to display.",
  pageSize = 10,
  searchable = true
}: DataTableProps<T>) {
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
          id="table-search"
          className="max-w-sm"
          label="Search table records"
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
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
                  <tr key={String(row.id ?? JSON.stringify(row))} className="transition-colors hover:bg-brand-50/40">
                    {columns.map((column) => (
                      <td key={column.key} className="table-td">
                        {row[column.key] as ReactNode}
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
