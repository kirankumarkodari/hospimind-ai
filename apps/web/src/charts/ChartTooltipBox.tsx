export interface ChartTooltipBoxProps {
  title: string;
  value: string;
  note: string;
}

/** The box that follows the pointer over a chart. */
export function ChartTooltipBox({ title, value, note }: ChartTooltipBoxProps) {
  return (
    <div className="rounded-md border border-line-strong bg-surface-card px-3 py-2 text-xs shadow-lg">
      <p className="text-ink-secondary">{title}</p>
      <p className="text-sm font-semibold">{value}</p>
      <p className="text-ink-secondary">{note}</p>
    </div>
  );
}
