import { api, apiBlob, apiText } from '../api';

const ACCOUNTING_PATH = '/accounting/payment-reconciliations';

export const getMyPayables = () => api('GET', '/me/payables');
export const getMyPaymentEvidences = () => api('GET', '/me/payment-evidences');
export const submitPaymentEvidence = (request) => api('POST', '/me/payment-evidences', request);

export const uploadEvidenceImage = (file) => {
  const form = new FormData();
  form.append('file', file);
  return api('POST', '/me/payment-evidences/upload', form);
};
export const getEvidenceImage = (filePath) =>
  apiBlob(`/payment-evidence-files/${encodeURIComponent(filePath.split('/').pop())}`);

export const getPendingReconciliations = () => api('GET', ACCOUNTING_PATH);
export const getReconciliationDetail = (evidenceId) => api('GET', `${ACCOUNTING_PATH}/${evidenceId}`);
export const confirmReconciliation = (evidenceId, request) =>
  api('POST', `${ACCOUNTING_PATH}/${evidenceId}/confirm`, request);
export const rejectReconciliation = (evidenceId, reason) =>
  api('POST', `${ACCOUNTING_PATH}/${evidenceId}/reject`, { reason });
export const getReceiptHtml = (receiptNumber) => apiText(`/receipts/${encodeURIComponent(receiptNumber)}`);

export function allocateInOrder(amount, payables) {
  let remainingCents = Math.round(Number(amount || 0) * 100);
  return Object.fromEntries(payables.map((payable) => {
    const payableCents = Math.round(Number(payable.remainingAmount || 0) * 100);
    const allocatedCents = Math.min(remainingCents, payableCents);
    remainingCents -= allocatedCents;
    return [String(payable.payableId), allocatedCents / 100];
  }));
}

export function mapEvidenceToRow(evidence) {
  return {
    ...evidence,
    id: String(evidence.evidenceId),
    maGiaoDich: evidence.externalTransactionId || `MC-${evidence.evidenceId}`,
    maCanHo: evidence.apartmentCode,
    soTienKhaiBao: Number(evidence.declaredAmount || 0),
    nganHangChuyen: evidence.transactionSource,
    maThamChieuNganHang: evidence.externalTransactionId || '—',
    ngayThanhToan: evidence.submittedAt,
    noiDungChuyenKhoan: evidence.transactionInfo || '',
    trangThaiDoiSoat: evidence.status,
    lyDoTuChoi: evidence.rejectionReason,
  };
}
