export const PAYMENT_SOURCES = {
  CHUYEN_KHOAN: 'Chuyển khoản ngân hàng',
  VI_DIEN_TU: 'Ví điện tử',
  TIEN_MAT: 'Tiền mặt tại quầy BQL',
};
export const sourceOptions = Object.entries(PAYMENT_SOURCES).map(([value, label]) => ({ value, label }));
export const formatVND = (v) => `${Number(v || 0).toLocaleString('vi-VN')} đ`;
export const formatTime = (v) => (v ? new Date(v).toLocaleString('vi-VN') : '—');
// So sánh tiền theo đơn vị 1/100 để tránh sai số số thực
export const toCents = (v) => Math.round(Number(v || 0) * 100);
export function allocateInOrder(amount, payables) {
  let left = toCents(amount);
  return Object.fromEntries(
    payables.map((p) => {
      const take = Math.min(left, toCents(p.remainingAmount));
      left -= take;
      return [p.payableId, take / 100];
    })
  );
}
