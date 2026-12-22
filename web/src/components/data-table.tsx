import type { Cell } from "@/features/lab/schema";
import { cn } from "@/lib/cn";

type Props = {
  name?: string;
  columns: Cell[];
  rows: Cell[][];
  highlight?: boolean;
  className?: string;
};

const CELL = "whitespace-nowrap px-3.5 py-2.5";

export function DataTable({
  name,
  columns,
  rows,
  highlight,
  className,
}: Props) {
  const rule = highlight ? "border-[#3c6d77]" : "border-[#2e4f59]";
  return (
    <div className={cn("min-w-0 font-mono text-[13px] leading-5", className)}>
      {name && (
        <div
          className={cn("px-0.5 pb-2", highlight ? "text-learn" : "text-muted")}
        >
          {name}
        </div>
      )}
      <div
        className={cn(
          "overflow-x-auto",
          highlight
            ? "pixel-frame bg-[#24505a] [--frame:var(--color-learn)]"
            : "bg-panel",
        )}
      >
        <table className="w-full text-left">
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.value}
                  scope="col"
                  className={cn(
                    CELL,
                    "border-b font-normal",
                    rule,
                    column.wrong ? "text-fail-text" : "text-[#c3d8d8]",
                  )}
                >
                  {column.value}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr
                // biome-ignore lint/suspicious/noArrayIndexKey: rows can repeat and never reorder
                key={rowIndex}
                className={cn("border-b last:border-b-0", rule)}
              >
                {row.map((cell, index) => (
                  <td
                    key={columns[index]?.value}
                    className={cn(CELL, cell.wrong && "text-fail-text")}
                  >
                    {cell.value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
