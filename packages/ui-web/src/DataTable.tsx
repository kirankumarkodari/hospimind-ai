import type { ReactNode } from 'react';

export interface Column<Row> {
  header: string;
  cell: (row: Row) => ReactNode;
  /** This column names the row, for screen readers. Left out everywhere: the first column does. */
  namesRow?: boolean;
}

export interface DataTableProps<Row> {
  /** Read out by screen readers; the visible heading sits above the table. */
  caption: string;
  columns: readonly Column<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => string;
}

/** Columns sit closer together on smaller laptops, so nine of them still fit. */
const CELL = 'px-2.5 py-2.5 min-[85rem]:px-3.5';

/** Narrow windows scroll the table sideways instead of squashing it. */
export function DataTable<Row>({ caption, columns, rows, rowKey }: DataTableProps<Row>) {
  const nameIndex = Math.max(
    0,
    columns.findIndex(({ namesRow }) => namesRow),
  );
  return (
    // "relative" keeps hidden screen-reader text inside the scrolling box, not sticking out of the page.
    <div className="relative -mx-2.5 overflow-x-auto min-[85rem]:-mx-3.5">
      <table className="w-full text-left whitespace-nowrap">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line-strong text-xs tracking-wider text-ink-secondary uppercase">
            {columns.map(({ header }) => (
              <th key={header} scope="col" className={`${CELL} font-medium`}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-line-subtle last:border-0">
              {columns.map(({ header, cell }, index) =>
                index === nameIndex ? (
                  <th key={header} scope="row" className={`${CELL} font-semibold`}>
                    {cell(row)}
                  </th>
                ) : (
                  <td key={header} className={`${CELL} tabular-nums`}>
                    {cell(row)}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
