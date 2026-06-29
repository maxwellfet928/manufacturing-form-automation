"use client";

import type { ColumnDef } from "@/lib/formConfig";
import type { ProductRow } from "@/lib/types";

interface Props {
  columns: ColumnDef[];
  rows: ProductRow[];
  onChange: (rows: ProductRow[]) => void;
}

// Repeating line-item table whose columns are driven by the selected product
// type. Demonstrates "variable tables based on product types".
export default function ProductTable({ columns, rows, onChange }: Props) {
  function emptyRow(): ProductRow {
    return Object.fromEntries(columns.map((c) => [c.key, ""]));
  }

  function update(i: number, key: string, val: string) {
    const next = rows.map((r, idx) => (idx === i ? { ...r, [key]: val } : r));
    onChange(next);
  }

  function addRow() {
    onChange([...rows, emptyRow()]);
  }

  function removeRow(i: number) {
    onChange(rows.filter((_, idx) => idx !== i));
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              {columns.map((c) => (
                <th key={c.key} className="px-3 py-2 font-medium">
                  {c.label}
                </th>
              ))}
              <th className="w-10 px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className="px-3 py-6 text-center text-slate-400"
                >
                  No items yet — add your first line item.
                </td>
              </tr>
            )}
            {rows.map((row, i) => (
              <tr key={i} className="border-t border-slate-100">
                {columns.map((c) => (
                  <td key={c.key} className="px-2 py-1">
                    <input
                      value={row[c.key] ?? ""}
                      placeholder={c.placeholder}
                      onChange={(e) => update(i, c.key, e.target.value)}
                      className="w-full rounded border border-slate-200 px-2 py-1 focus:border-sky-500 focus:outline-none"
                    />
                  </td>
                ))}
                <td className="px-2 py-1 text-center">
                  <button
                    type="button"
                    onClick={() => removeRow(i)}
                    aria-label="Remove row"
                    className="rounded px-2 py-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        onClick={addRow}
        className="rounded-md border border-sky-300 bg-sky-50 px-3 py-1.5 text-sm font-medium text-sky-700 hover:bg-sky-100"
      >
        + Add line item
      </button>
    </div>
  );
}
