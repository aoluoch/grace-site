import { type ReactNode, useState } from "react";
import { Pager } from "../Paged";

export interface Column<T> {
  label: string;
  cell: (row: T) => ReactNode;
}

const PAGE = 50;

/**
 * A table on wide screens; on phones each row becomes a labelled block.
 * More than 50 rows are shown a page at a time.
 */
export function Table<T>({
  caption,
  columns,
  rows,
  rowKey,
  empty,
}: {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  empty: string;
}) {
  const [wanted, setPage] = useState(0);
  // A search can leave fewer pages than before.
  const page = Math.min(wanted, Math.max(0, Math.ceil(rows.length / PAGE) - 1));
  if (rows.length === 0) {
    return (
      <p className="rounded-lg border border-line bg-white p-5 text-sm text-muted">{empty}</p>
    );
  }
  return (
    <>
    <div className="overflow-hidden rounded-lg border border-line bg-white">
      <table className="w-full text-left text-[13px] leading-[19px]">
        <caption className="sr-only">{caption}</caption>
        <thead className="hidden bg-ivory text-muted md:table-header-group">
          <tr>
            {columns.map(({ label }, index) => (
              <th key={index} scope="col" className="px-3.5 py-3 font-semibold">
                {label || <span className="sr-only">Actions</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(page * PAGE, (page + 1) * PAGE).map((row) => (
            <tr key={rowKey(row)} className="block border-t border-line px-3.5 py-3 first:border-t-0 md:table-row md:p-0 md:first:border-t">
              {columns.map(({ label, cell }, index) => (
                <td key={index} className="flex items-center justify-between gap-4 py-1 md:table-cell md:px-3.5 md:py-2">
                  {label && (
                    <span className="font-semibold text-muted md:hidden" aria-hidden="true">
                      {label}
                    </span>
                  )}
                  <span className="min-w-0 break-words">{cell(row)}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <Pager page={page} more={rows.length > (page + 1) * PAGE} onPage={setPage} />
    </>
  );
}
