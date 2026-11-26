import React from 'react';

/**
 * Tender/ERP-Style Dual-Header Table
 * Header Row 1: #C6EBC5 (Mint Green) with 'S.No' and column index numbers (1, 2, 3, 4, 5...)
 * Header Row 2: #f8d7da (Soft Pink) with column names
 * Summary/Total Row: #fee8c8 (Soft Peach) with 'TOTAL' and stats
 * Data Rows: #FAF4E2 / #FFF8E7 (Soft Cream Yellow) with solid black borders
 * Warnings/Missing: text-red-600 font-bold ('No File', 'No Deadline', etc.)
 */
export const Table = ({
  headers = [],
  children,
  showSNo = true,
  hasCheckbox = false,
  checkboxHeader = null,
  totalRow = null,
  emptyMessage = 'No records found',
  className = '',
}) => {
  // If the first header is explicitly 'S.No' or '#', normalize so S.No isn't duplicated
  const displayHeaders =
    headers.length > 0 && (headers[0] === 'S.No' || headers[0] === 's.no' || headers[0] === '#')
      ? headers.slice(1)
      : headers;

  return (
    <div className={`overflow-x-auto rounded-lg border-2 border-black bg-white shadow-sm ${className}`}>
      <table className="min-w-full border-collapse text-left text-xs border border-black">
        {/* DUAL HEADER */}
        <thead>
          {/* Row 1: Green #C6EBC5 with S.No and Index Numbers (1, 2, 3, 4...) */}
          <tr className="bg-[#C6EBC5] text-black font-bold text-center border-b border-black">
            {hasCheckbox && (
              <th className="border border-black px-2.5 py-2 text-center w-10 text-black font-bold">
                #
              </th>
            )}
            {showSNo && (
              <th className="border border-black px-2.5 py-2 text-center font-bold text-black w-14">
                S.No
              </th>
            )}
            {displayHeaders.map((_, idx) => (
              <th
                key={idx}
                className="border border-black px-2.5 py-2 text-center font-bold text-black whitespace-nowrap"
              >
                {idx + 1}
              </th>
            ))}
          </tr>

          {/* Row 2: Pink #f8d7da with actual Column Names */}
          <tr className="bg-[#f8d7da] text-black font-bold text-center border-b border-black">
            {hasCheckbox && (
              <th className="border border-black px-2.5 py-2 text-center">
                {checkboxHeader || ''}
              </th>
            )}
            {showSNo && (
              <th className="border border-black px-2.5 py-2 text-center font-bold text-black">
                {/* Empty below S.No */}
              </th>
            )}
            {displayHeaders.map((h, idx) => (
              <th
                key={idx}
                className="border border-black px-2.5 py-2 font-bold text-black text-center whitespace-nowrap"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>

        {/* Total/Summary Row (#fee8c8) and Data Rows */}
        <tbody className="divide-y divide-black bg-[#FAF4E2]">
          {totalRow && (
            <tr className="bg-[#fee8c8] text-black font-bold border-b border-black">
              {totalRow}
            </tr>
          )}
          {children}
        </tbody>
      </table>
    </div>
  );
};

export const TableRow = ({ children, index = 0, isSelected = false, className = '' }) => {
  // Alternating between soft cream yellow #FAF4E2 and #FFF8E7
  const bgStyle = isSelected
    ? 'bg-[#ffe4b5]'
    : index % 2 === 0
    ? 'bg-[#FAF4E2]'
    : 'bg-[#FFF8E7]';

  return (
    <tr
      className={`border-b border-black transition-colors ${bgStyle} hover:bg-[#F3E8C5] ${className}`}
    >
      {children}
    </tr>
  );
};

export const TableCell = ({
  children,
  className = '',
  align = 'center',
  nowrap = false,
  isBold = false,
  isDanger = false,
  colSpan,
}) => {
  const alignClass =
    align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left';

  return (
    <td
      colSpan={colSpan}
      className={`border border-black px-2.5 py-2 text-xs text-black align-middle ${alignClass} ${
        nowrap ? 'whitespace-nowrap' : ''
      } ${isBold ? 'font-bold' : 'font-medium'} ${
        isDanger ? 'text-red-600 font-bold' : ''
      } ${className}`}
    >
      {children}
    </td>
  );
};

export const EmptyState = ({
  title = 'No data available',
  description = 'There are no items to show at the moment.',
  action,
}) => {
  return (
    <div className="p-8 text-center bg-[#FAF4E2] rounded-lg border-2 border-black my-4">
      <div className="w-12 h-12 mx-auto rounded-full bg-[#C6EBC5] flex items-center justify-center text-black mb-3 border border-black shadow-xs">
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
          />
        </svg>
      </div>
      <h3 className="text-sm font-bold text-black">{title}</h3>
      <p className="text-xs text-slate-700 mt-1 max-w-sm mx-auto font-medium">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
