import "./common.css";

/**
 * Bảng dữ liệu dùng chung.
 *
 * columns: [{ key, header, render?(row, index), align?: "left"|"center"|"right", width? }]
 * data: mảng object
 * rowKey: tên trường làm key (mặc định "id") hoặc hàm (row) => key
 * pagination: { page (từ 1), pageSize, total, onPageChange(page) }  (tuỳ chọn)
 */
export default function DataTable({
  columns,
  data = [],
  rowKey = "id",
  loading = false,
  emptyText = "Chưa có dữ liệu",
  onRowClick,
  pagination,
}) {
  const getKey = (row, i) =>
    typeof rowKey === "function" ? rowKey(row) : row[rowKey] ?? i;

  const totalPages = pagination
    ? Math.max(1, Math.ceil(pagination.total / pagination.pageSize))
    : 1;

  return (
    <div className="dt">
      <div className="dt-scroll">
        <table className="dt-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  style={{ width: col.width, textAlign: col.align || "left" }}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td className="dt-state" colSpan={columns.length}>
                  Đang tải dữ liệu...
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td className="dt-state" colSpan={columns.length}>
                  {emptyText}
                </td>
              </tr>
            ) : (
              data.map((row, i) => (
                <tr
                  key={getKey(row, i)}
                  className={onRowClick ? "dt-clickable" : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {columns.map((col) => (
                    <td key={col.key} style={{ textAlign: col.align || "left" }}>
                      {col.render ? col.render(row, i) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="dt-pager">
          <span>
            Trang {pagination.page} / {totalPages} · {pagination.total} bản ghi
          </span>
          <div className="dt-pager-actions">
            <button
              type="button"
              className="btn"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
            >
              Trước
            </button>
            <button
              type="button"
              className="btn"
              disabled={pagination.page >= totalPages}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
            >
              Sau
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
