import { Inbox } from 'lucide-react';

const alignClass = { left: 'text-left', right: 'text-right', center: 'text-center' };

export default function DataTable({ columns, rows, emptyMessage = 'No records found.', onRowClick }) {
  const interactive = Boolean(onRowClick);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
          <thead className="bg-slate-50/80">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 ${alignClass[column.align ?? 'left']}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-14 text-center">
                  <Inbox size={22} className="mx-auto mb-2 text-slate-300" />
                  <p className="text-sm text-slate-500">{emptyMessage}</p>
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={interactive ? () => onRowClick(row) : undefined}
                  tabIndex={interactive ? 0 : undefined}
                  className={`group transition-colors duration-150 ${
                    interactive
                      ? 'cursor-pointer outline-none hover:bg-slate-50/80 focus-visible:bg-slate-50'
                      : 'hover:bg-slate-50/50'
                  }`}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`whitespace-nowrap px-4 py-3.5 ${alignClass[column.align ?? 'left']} ${
                        column.className ?? 'text-slate-600'
                      }`}
                    >
                      {column.render ? column.render(row) : row[column.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
