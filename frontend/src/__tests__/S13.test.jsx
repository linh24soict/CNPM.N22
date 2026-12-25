import React from 'react';
import {
  cleanup,
  render,
  screen,
  waitFor,
  fireEvent,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { api } from '../api.js';
import FeeReportsPage from '../pages/s13/FeeReportsPage';

vi.mock('../api.js', () => ({
  api: vi.fn(),
}));

const report = {
  receivableAmount: 1500000,
  collectedAmount: 1000000,
  outstandingAmount: 500000,
  breakdown: [
    {
      periodId: '12',
      periodName: 'Tháng 12/2026',
      buildingId: '3',
      buildingName: 'Tòa A',
    },
  ],
};

const reportItems = [
  {
    payableId: '301',
    periodId: '12',
    periodCode: '2026-12',
    periodName: 'Tháng 12/2026',
    buildingId: '3',
    buildingName: 'Tòa A',
    apartmentId: '101',
    apartmentCode: 'A101',
    feeTypeId: '4',
    feeTypeName: 'Phí quản lý',
    receivableAmount: 1500000,
    collectedAmount: 1000000,
    outstandingAmount: 500000,
    dueDate: '2026-12-31',
    status: 'CON_NO_TRONG_HAN',
  },
];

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

  api.mockImplementation(async (method, path) => {
    if (path.startsWith('/accounting/collection-reports/items')) {
      return reportItems;
    }

    if (path.startsWith('/accounting/collection-reports')) {
      return report;
    }

    throw new Error(`Unexpected API: ${path}`);
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

async function renderFeeReportsPage() {
  render(
    <FeeReportsPage
      currentUser={{ role: 'ACCOUNTANT' }}
    />,
  );

  await screen.findByText(
    'Báo cáo thu phí & Công nợ tổng hợp (US13)',
  );

  await waitFor(() => {
    expect(api).toHaveBeenCalledWith(
      'GET',
      '/accounting/collection-reports',
    );

    expect(api).toHaveBeenCalledWith(
      'GET',
      '/accounting/collection-reports/items',
    );
  });
}

// TC01: Tải báo cáo tổng hợp và chi tiết.
it('loads collection report summary and detailed items', async () => {
  await renderFeeReportsPage();

  expect(api).toHaveBeenCalledWith(
    'GET',
    '/accounting/collection-reports',
  );

  expect(api).toHaveBeenCalledWith(
    'GET',
    '/accounting/collection-reports/items',
  );

  expect(
    await screen.findByText('A101 (Tòa A)'),
  ).toBeTruthy();
});

// TC02: Hiển thị số liệu báo cáo và trạng thái công nợ.
it('displays collection statistics and debt status', async () => {
  await renderFeeReportsPage();

  expect(
    screen.getByText('Tổng phải thu'),
  ).toBeTruthy();

  expect(
    screen.getByText(/Đã thu thực tế/),
  ).toBeTruthy();

  expect(
    screen.getByText('Phí quản lý'),
  ).toBeTruthy();

  expect(
    screen.getByText('Còn nợ trong hạn'),
  ).toBeTruthy();

  expect(
    screen.getByText('A101 (Tòa A)'),
  ).toBeTruthy();
});

// TC03: Xuất báo cáo CSV.
it('exports the current collection report as CSV', async () => {
  await renderFeeReportsPage();

  const createObjectURL = vi.fn(() => 'blob:test');
  const revokeObjectURL = vi.fn();

  vi.stubGlobal('URL', {
    createObjectURL,
    revokeObjectURL,
  });

  const clickSpy = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(() => {});

  fireEvent.click(
    screen.getByRole('button', {
      name: /xuất báo cáo excel/i,
    }),
  );

  expect(createObjectURL).toHaveBeenCalledWith(
    expect.any(Blob),
  );

  expect(clickSpy).toHaveBeenCalled();

  const link = clickSpy.mock.instances[0];

  expect(link.getAttribute('download')).toContain('.csv');

  expect(revokeObjectURL).toHaveBeenCalledWith('blob:test');

  clickSpy.mockRestore();
});

// TC04: Xử lý khi API tải báo cáo thất bại.
it('displays an error when collection report API fails', async () => {
  api.mockRejectedValue(new Error('Server unavailable'));

  render(
    <FeeReportsPage
      currentUser={{ role: 'ACCOUNTANT' }}
    />,
  );

  expect(
    await screen.findByText('Không thể tải báo cáo'),
  ).toBeTruthy();
});