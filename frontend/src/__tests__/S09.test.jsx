
import React from 'react';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import feeApi from '../api/feeApi';
import propertyApi from '../api/propertyApi';
import { loadPropertyOptions } from '../api/s08Notifications';
import ResidentFeesPage from '../pages/resident/ResidentFeesPage';

vi.mock('../api/feeApi', () => ({
  default: {
    getMyPayables: vi.fn(),
    getResidentDebt: vi.fn(),
    getResidentPaymentHistory: vi.fn(),
    getVoluntaryCampaigns: vi.fn(),
    registerVoluntaryFee: vi.fn(),
  },
}));

vi.mock('../api/propertyApi', () => ({
  default: {
    getApartments: vi.fn(),
  },
}));

vi.mock('../api/s08Notifications', () => ({
  loadPropertyOptions: vi.fn(),
}));

const apartment = {
  apartmentId: '10',
  apartmentCode: 'A-101',
  periods: [
    {
      periodId: '51',
      periodCode: 'KT-12',
      periodName: 'Tháng 12',
      dueDate: '2026-12-31',
      fees: [
        {
          payableId: '100',
          feeCode: 'PQL',
          feeName: 'Phí quản lý',
          amount: 500000,
          paidAmount: 200000,
          status: 'QUA_HAN',
          quantity: 100,
          unitPrice: 5000,
        },
      ],
    },
  ],
};

const confirmedPayment = {
  entryId: '201',
  externalReference: 'TX-CONFIRM-001',
  apartmentId: '10',
  periodId: '51',
  periodCode: 'KT-12',
  periodName: 'Tháng 12',
  feeName: 'Phí quản lý',
  amount: 200000,
  transactionAmount: 200000,
  paymentMethod: 'CHUYEN_KHOAN',
  paidAt: '2026-12-20T10:30:00',
  status: 'CONFIRMED',
  confirmedAt: '2026-12-20T11:00:00',
};

const rejectedPayment = {
  entryId: '202',
  externalReference: 'TX-REJECT-002',
  apartmentId: '10',
  periodId: '51',
  periodCode: 'KT-12',
  periodName: 'Tháng 12',
  feeName: 'Phí quản lý',
  amount: null,
  transactionAmount: 300000,
  paymentMethod: 'CHUYEN_KHOAN',
  paidAt: '2026-12-21T09:00:00',
  status: 'REJECTED',
  rejectionReason: 'Thông tin giao dịch không hợp lệ',
};

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  }));

  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );

  loadPropertyOptions.mockResolvedValue([
    { id: '10', code: 'A-101' },
  ]);

  propertyApi.getApartments.mockResolvedValue({
    data: { items: [{ id: '10', code: 'A-101' }] },
  });

  feeApi.getMyPayables.mockResolvedValue({
    data: { apartments: [apartment] },
  });

  feeApi.getResidentDebt.mockResolvedValue({
    data: {
      totalDebt: 300000,
      overdueDebt: 150000,
    },
  });

  feeApi.getVoluntaryCampaigns.mockResolvedValue({
    data: [],
  });

  feeApi.getResidentPaymentHistory.mockImplementation(
    async (params) => {
      if (params.status === 'REJECTED') {
        return {
          data: {
            items: [rejectedPayment],
            pagination: { totalItems: 1 },
          },
        };
      }

      return {
        data: {
          items: [confirmedPayment, rejectedPayment],
          pagination: { totalItems: 2 },
        },
      };
    },
  );
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

async function renderResidentFeesPage() {
  render(<ResidentFeesPage currentUser={{ role: 'RESIDENT' }} />);

  await screen.findByText('Khoản phí & Nghĩa vụ thanh toán của tôi');

  await waitFor(() => {
    expect(feeApi.getResidentDebt).toHaveBeenCalledWith({
      apartmentId: '10',
    });
  });
}

async function openHistoryTab() {
  fireEvent.click(
    screen.getByRole('tab', {
      name: /lịch sử thanh toán & công nợ/i,
    }),
  );

  await screen.findByText('TX-CONFIRM-001');
}

// TC01: Load dữ liệu khoản phí và hiển thị tổng công nợ.
it('loads resident payables and displays debt summary', async () => {
  await renderResidentFeesPage();

  expect(feeApi.getMyPayables).toHaveBeenCalled();
  expect(loadPropertyOptions).toHaveBeenCalled();

  expect(
    screen.getByText('Tổng còn phải thanh toán (1 khoản)'),
  ).toBeTruthy();

  expect(screen.getByText(/Trong đó nợ quá hạn/)).toBeTruthy();
});

// TC02: Gọi API debt đúng căn hộ.
it('requests resident debt for the selected apartment', async () => {
  await renderResidentFeesPage();

  expect(feeApi.getResidentDebt).toHaveBeenCalledWith({
    apartmentId: '10',
  });
});

// TC03: Hiển thị lịch sử thanh toán.
it('loads and displays resident payment history', async () => {
  await renderResidentFeesPage();
  await openHistoryTab();

  expect(
    screen.getByText('TX-CONFIRM-001'),
  ).toBeTruthy();

  expect(
    screen.getByText('TX-REJECT-002'),
  ).toBeTruthy();

  expect(
    feeApi.getResidentPaymentHistory,
  ).toHaveBeenCalledWith({
    apartmentId: '10',
    periodId: undefined,
    status: undefined,
    page: 1,
    size: 8,
  });
});

// TC04: Hiển thị đúng trạng thái giao dịch.
it('displays confirmed and rejected payment statuses', async () => {
  await renderResidentFeesPage();
  await openHistoryTab();

  expect(screen.getByText('Đã xác nhận')).toBeTruthy();
  expect(screen.getByText('Từ chối đối soát')).toBeTruthy();
});

// TC05: Xem chi tiết giao dịch bị từ chối.
it('opens payment details and displays rejection reason', async () => {
  await renderResidentFeesPage();
  await openHistoryTab();

  const rejectedRow = screen
    .getByText('TX-REJECT-002')
    .closest('tr');

  expect(rejectedRow).toBeTruthy();

  fireEvent.click(
    within(rejectedRow).getByRole('button', {
      name: /chi tiết/i,
    }),
  );

  await screen.findByText(
    'Thông tin giao dịch không hợp lệ',
  );

expect(
  screen.getAllByText('TX-REJECT-002').length,
).toBeGreaterThan(0);
});

// TC06: Lấy số lượng giao dịch bị từ chối.
it('requests rejected payment count for the selected apartment', async () => {
  await renderResidentFeesPage();

  await waitFor(() => {
    expect(
      feeApi.getResidentPaymentHistory,
    ).toHaveBeenCalledWith({
      apartmentId: '10',
      status: 'REJECTED',
      page: 1,
      size: 1,
    });
  });
});
