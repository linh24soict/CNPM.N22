import { beforeEach, describe, expect, it, vi } from 'vitest';

const { apiMock, apiTextMock } = vi.hoisted(() => ({ apiMock: vi.fn(), apiTextMock: vi.fn() }));
vi.mock('../api', () => ({ api: apiMock, apiText: apiTextMock }));

import {
  allocateInOrder,
  confirmReconciliation,
  getMyPaymentEvidences,
  getMyPayables,
  getPendingReconciliations,
  getReceiptHtml,
  getReconciliationDetail,
  mapEvidenceToRow,
  rejectReconciliation,
  submitPaymentEvidence,
} from './paymentReconciliationApi';

describe('payment reconciliation API client', () => {
  beforeEach(() => {
    apiMock.mockReset();
    apiTextMock.mockReset();
  });

  it('uses the resident endpoints and forwards the evidence payload', async () => {
    const payload = {
      apartmentId: '1001',
      transactionSource: 'CHUYEN_KHOAN',
      externalTransactionId: 'BANK-42',
      declaredAmount: 300000,
      transactionInfo: 'A-101 nop phi',
    };
    await getMyPayables();
    await getMyPaymentEvidences();
    await submitPaymentEvidence(payload);

    expect(apiMock.mock.calls).toEqual([
      ['GET', '/me/payables'],
      ['GET', '/me/payment-evidences'],
      ['POST', '/me/payment-evidences', payload],
    ]);
  });

  it('uses the accounting reconciliation routes and request bodies', async () => {
    const confirmation = {
      receivedAmount: 500,
      receivedAt: '2026-12-20T09:30:00',
      allocations: [{ payableId: '201', amount: 500 }],
    };
    await getPendingReconciliations();
    await getReconciliationDetail('7');
    await confirmReconciliation('7', confirmation);
    await rejectReconciliation('7', 'Sai số tiền');
    await getReceiptHtml('PT 1/2');

    expect(apiMock.mock.calls).toEqual([
      ['GET', '/accounting/payment-reconciliations'],
      ['GET', '/accounting/payment-reconciliations/7'],
      ['POST', '/accounting/payment-reconciliations/7/confirm', confirmation],
      ['POST', '/accounting/payment-reconciliations/7/reject', { reason: 'Sai số tiền' }],
    ]);
    expect(apiTextMock).toHaveBeenCalledWith('/receipts/PT%201%2F2');
  });

  it('allocates by the existing payable order and maps backend evidence fields', () => {
    expect(allocateInOrder(120, [
      { payableId: '201', remainingAmount: 80 },
      { payableId: '202', remainingAmount: 90 },
    ])).toEqual({ '201': 80, '202': 40 });

    expect(mapEvidenceToRow({
      evidenceId: '7',
      apartmentId: '1001',
      apartmentCode: 'A-101',
      transactionSource: 'CHUYEN_KHOAN',
      externalTransactionId: 'BANK-42',
      declaredAmount: 500,
      transactionInfo: 'A-101 nop phi',
      status: 'CHO_DOI_SOAT',
      submittedAt: '2026-12-20T09:30:00',
    })).toMatchObject({
      id: '7',
      maGiaoDich: 'BANK-42',
      maCanHo: 'A-101',
      soTienKhaiBao: 500,
      trangThaiDoiSoat: 'CHO_DOI_SOAT',
    });
  });
});
