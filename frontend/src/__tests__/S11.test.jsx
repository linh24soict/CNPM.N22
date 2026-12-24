import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import PaymentReconcilePage from '../pages/s11/PaymentReconcilePage';
import { allocateInOrder } from '../pages/s11/paymentShared';

global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
window.matchMedia = vi.fn(() => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));

const evidence = { evidenceId: '7', apartmentCode: 'A-101', declaredAmount: 500, transactionSource: 'CHUYEN_KHOAN', externalTransactionId: 'FT1' };
const openPayables = [{ payableId: '1', feeName: 'Phí dịch vụ', remainingAmount: 800, dueDate: '2026-12-31' }];

describe('S11 đối soát', () => {
  beforeEach(() => {
    global.fetch = vi.fn(async (url, { method }) => {
      let data = [evidence];
      if (url.endsWith('/7')) data = { evidence, openPayables };
      if (method === 'POST') data = { receiptNumber: 'BN-1' };
      return { ok: true, status: 200, json: async () => ({ data }) };
    });
  });

  it('phân bổ theo thứ tự nợ', () => {
    expect(allocateInOrder(100, [{ payableId: 'a', remainingAmount: 60 }, { payableId: 'b', remainingAmount: 90 }]))
      .toEqual({ a: 60, b: 40 });
  });

  it('gọi API xác nhận đúng dữ liệu', async () => {
    render(<PaymentReconcilePage currentUser={{ role: 'ACCOUNTANT' }} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Đối soát' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Xác nhận đã nhận tiền' }));
    await waitFor(() => expect(screen.getByText(/BN-1/)).toBeTruthy());
    const [url, options] = fetch.mock.calls.find(([, o]) => o.method === 'POST');
    expect(url).toMatch(/payment-reconciliations\/7\/confirm$/);
    expect(JSON.parse(options.body)).toMatchObject({ receivedAmount: 500, allocations: [{ payableId: '1', amount: 500 }] });
  });
});
