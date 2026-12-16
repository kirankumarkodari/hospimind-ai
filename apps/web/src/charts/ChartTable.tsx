export interface ChartTableProps {
  caption: string;
  columns: readonly string[];
  /** One list per row, in the order of the columns. The first value names the row. */
  rows: readonly (readonly string[])[];
}

/** A chart's numbers for screen readers, which cannot read the drawing. Not visible on screen. */
export function ChartTable({ caption, columns, rows }: ChartTableProps) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column} scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, ...values]) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            {values.map((value, index) => (
              <td key={columns[index + 1]}>{value}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
